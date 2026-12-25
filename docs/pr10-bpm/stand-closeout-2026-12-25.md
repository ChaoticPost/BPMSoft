# Стенд ПР12: протокол технических прогонов (закрытие замечаний)

Дата прогонов: 24–25.12.2026.Стенд: https://study-mirea389.cloudbpm.ru/.
Пользователи: PR11_EMPLOYEE (сотрудник ProfIT), PR11_OWNER (владелец ProfIT),
PR11_NO_ROLE (без проектной роли), Supervisor (администратор платформы).
Все тестовые версии имеют префикс PR12_EVIDENCE_ и сохранены на стенде.
Опубликованная версия «PR12 Одобрение версии» v1 (16b7fe05-3a23-4235-b06a-7c8bfb10a041)
не изменялась: статус PUBLISHED, дата публикации 2026-12-19T08:00:51Z.

## 1. Инвентаризация

### 1.1. Процессы ChuPR12*

В библиотеке процессов (VwProcessLib, тег «Business Process») три активных
бизнес-процесса, все Enabled = true:

| Схема | Название | UId |
|---|---|---|
| ChuPR12RequestApproval | PR12 Направление версии на визирование OWNER | 365a5547-e20d-4bb4-b584-79f247c439c6 |
| ChuPR12PublishApproved | PR12 Публикация после положительной визы | a9d44a72-8609-45b3-929d-c9842274b402 |
| ChuPR12ReturnRejected | PR12 Возврат отклонённой версии и задача сотруднику | 36be1246-8b2d-4364-bec1-a77f1d4149a4 |

Связанные схемы того же пакета: кейс ChuPR12TestVersionCase
(DcmSchemaManager, «PR12 Подготовка и публикация версии теста», UId
6abfae3d-5cb2-49cc-ad4e-681d3e16b97e) и статический класс ChuPR12Workflow
(SourceCodeSchemaManager, UId def2702b-070f-4365-82d4-910c9d291c19),
в котором сосредоточена вся бизнес-логика смены статуса.

Элементы процессов (по метаданным схем):

- ChuPR12RequestApproval: StartSignal → ScriptTask BeginApproval
  (вызов ChuPR12Workflow.Begin) → UserTask VisaOwner
  (ApproverType = 2, RoleId = OwnerRole) → End.
- ChuPR12PublishApproved: StartSignal (параметр SignalVisa) →
  ScriptTask ApplyDecision (ChuPR12Workflow.ValidateContent →
  ChuPR12Workflow.Publish либо ChuPR12Workflow.ReturnDraft) → End.
- ChuPR12ReturnRejected: StartSignal (параметр SignalVisa) →
  ScriptTask ApplyDecision (ChuPR12Workflow.ReturnDraft) → End.

Ручных элементов смены статуса в процессах нет: статус меняется только
внутри ScriptTask через методы ChuPR12Workflow, которые сами проверяют
основания перехода.

### 1.2. Объект версий и поле статуса

Объект: ChuTestVersion «Версия теста ProfIT» (EntitySchemaManager,
UId 35e9479a-ec81-43ef-aef7-186bfec88020). Поле статуса ChuStatus —
справочник ChuTestVersionStatus «Статусы версий теста ProfIT»:

| Статус | Id |
|---|---|
| DRAFT | 4757ee7e-e013-407a-a600-baf96fc3759d |
| ON_APPROVAL | 4be0554b-a261-4c50-88b0-a1ffe4147f1c |
| PUBLISHED | e1580341-af52-49ca-b40c-e886a06bf1c6 |
| ARCHIVED | 209317e0-99a9-4c04-afe3-b2d555e31e33 |

Дополнительные поля процесса: ChuOnlineTest, ChuVersionNumber,
ChuSuccessThreshold, ChuProductGroup, ChuApprovalRequestedAt,
ChuApprovalInitiator, ChuPublishedAt. Визы — отдельный объект
ChuTestVersionVisa (UId 5f971f96-2bac-4ad5-9786-19131e6100d9).

Допустимые переходы по кода ChuPR12Workflow и сервисным методам
ChuProfITSecurityService:

- DRAFT → ON_APPROVAL: SaveDraftTestVersion со statusId = ON_APPROVAL
  (роль TEST_MANAGE; требуются товарная группа и порог > 0; проставляются
  ChuApprovalRequestedAt и ChuApprovalInitiator; запускается
  ChuPR12RequestApproval, который создает визу VisaOwner).
- ON_APPROVAL → PUBLISHED: только процесс ChuPR12PublishApproved после
  положительной визы контакта с ролью Owner; внутри ApplyDecision
  дополнительно вызывается ValidateContent — при ошибке содержимого
  вместо Publish вызывается ReturnDraft.
- ON_APPROVAL → DRAFT: ChuPR12ReturnRejected (отрицательная/отмененная
  виза) либо ChuPR12PublishApproved при положительной визе и невалидном
  содержимом; оба вызывают ReturnDraft, который создает задачу
  «PR12 Доработать версию» ответственному-инициатору.
- PUBLISHED → ARCHIVED: ArchiveTestVersion (TEST_MANAGE, только из
  PUBLISHED), запись статуса через доверенный серверный путь.
- Прямой записи статуса нет: колонка ChuStatusId изменяется только
  перечисленными методами; SaveDraftTestVersion отклоняет любой
  целевой статус кроме DRAFT/ON_APPROVAL, а для существующей записи —
  только из состояния DRAFT.

### 1.3. Старый процесс PublishTestVersion

В библиотеке процессов и в SysSchema записей *PublishTestVersion* нет
(0 строк по обоим представлениям). Процесс на стенде отсутствует,
запустить его невозможно — проверка запуска не применима.

### 1.4. Baseline

Опубликованная версия онлайн-теста «PR12 Тест согласования»:
«PR12 Одобрение версии» v1, Id 16b7fe05-3a23-4235-b06a-7c8bfb10a041,
PUBLISHED, ChuPublishedAt 2026-12-19T08:00:51Z — до прогонов и после
них состояние не изменилось.

## 2. Владение переходом статуса

### 2.1. Допустимый путь (подтвержден прогоном)

Версия PR12_EVIDENCE_BYPASS v11, Id 860d284f-c1fc-44a2-90ef-93d17e8987f0
(вопрос 7100d992-…, два варианта ответа):

- 24.12 23:29:53Z — PR11_EMPLOYEE вызвал SaveDraftTestVersion
  (statusId = ON_APPROVAL): Success, версия ON_APPROVAL,
  ChuApprovalRequestedAt проставлен. Экземпляр ChuPR12RequestApproval
  ждал решения визы до 23:51:00.
- 24.12 23:51 — PR11_OWNER утвердил визу в интерфейсе (кнопка
  «Утвердить», снимок r45; виза r32).
- 24.12 23:51:00Z — ChuPR12PublishApproved Completed; виза
  a4737466-04a3-47c7-8882-08b72e41d585 = Положительная (r32);
  версия PUBLISHED, ChuPublishedAt 2026-12-24T23:51:00.639Z (r33).

### 2.2. Попытки обхода — все отклонены

UI, PR11_EMPLOYEE, версия PR12_EVIDENCE_UIEDIT v16
(89a73d6c-7588-49fe-92a5-2bf31d3597ad, DRAFT):

| Попытка | Ожидание | Факт | Итог |
|---|---|---|---|
| Открыть справочник статуса в карточке | показывает все 4 статуса | показаны ARCHIVED/DRAFT/ON_APPROVAL/PUBLISHED (r27) | info |
| Выбрать PUBLISHED и нажать «Сохранить» | отказ | UI отправил SaveDraftTestVersion со statusId = PUBLISHED (e1580341-…); ответ Success=false «ProfIT: PR12: статус меняется только процессом согласования», показан диалог с ОК (r28, r29); версия осталась DRAFT | pass |
| Меню «Действия» карточки | нет смены статуса | только «Подписаться на обновление ленты», «Настроить права доступа», «Направить на согласование ProfIT», «Архивировать версию ProfIT» (r30, r31) | pass |

API, PR11_EMPLOYEE и PR11_OWNER (версии в состояниях DRAFT, ON_APPROVAL,
PUBLISHED):

| Попытка | Ожидание | Факт | Итог |
|---|---|---|---|
| UpdateQuery ChuTestVersion: ChuStatusId → PUBLISHED / ON_APPROVAL / ARCHIVED, правка ChuNotes, ChuOnlineTest | отказ | HTTP 500, SecurityException CanManageLookups у обоих пользователей | pass |
| InsertQuery ChuTestVersion (статус PUBLISHED и DRAFT) | отказ | SecurityException CanManageLookups | pass |
| SaveDraftTestVersion statusId = PUBLISHED или ARCHIVED | отказ | «PR12: статус меняется только процессом согласования» | pass |
| PublishTestVersion на версии DRAFT | отказ | «PR12: необходима положительная виза OWNER текущего согласования» | pass |
| ArchiveTestVersion на версии DRAFT | отказ | Security error | pass |
| ProcessEngineService RunProcess / RunSpecifiedProcessVersion | отказ | ProcessCannotBeManuallyStartedException для всех пользователей — процессы запускаются только сигналами | pass |

PR11_NO_ROLE: все три метода сервиса → отказ TEST_MANAGE;
UpdateQuery ChuTestVersion → success, rowsAffected = 0
(запись недоступна правами).

Supervisor: UpdateQuery к ChuTestVersion выполняется (администратор
платформы, не проектная роль) — зафиксировано как свойство платформы,
не как обход проектных правил.

Контрольная запись после всех попыток: PR12_EVIDENCE_UIEDIT осталась
DRAFT, PR12_EVIDENCE_BYPASS осталась PUBLISHED без изменений полей.

### 2.3. Журнал процессов

SysProcessLog (запросы SelectQuery, 24–25.12): все переходы выполнены
экземплярами процессов ChuPR12*, статусы Completed:

- 24.12 23:29:53→23:51:00 «PR12 Направление версии на визирование
  OWNER» (ChuPR12RequestApproval) — CreatedBy: системный контакт
  (запуск по сигналу в доверенном контексте).
- 24.12 23:51:00→23:51:00.930 «PR12 Публикация после положительной
  визы» (ChuPR12PublishApproved) — CreatedBy: PR11 Владелец ProfIT.
- 25.12 00:00:24→00:03:21, 00:05:23→00:09:58, 00:11:11→00:12:31
  «PR12 Направление версии на визирование OWNER» — CreatedBy: системный
  контакт.
- 25.12 00:03:21→00:03:22 «PR12 Публикация после положительной визы»
  (прогон 2) и 00:12:31→00:12:32 (прогон 3) — CreatedBy: PR11 Владелец.
- 25.12 00:09:58→00:09:59 «PR12 Возврат отклонённой версии и задача
  сотруднику» (ChuPR12ReturnRejected) — CreatedBy: PR11 Владелец ProfIT.

Ошибочных записей по версиям PR12_EVIDENCE_* в журнале нет; старые
ошибки 19.12 сохранены без очистки (r26).

## 3. Неуспешная проверка содержания

Версия PR12_EVIDENCE_CONTENT_CHECK v15, Id
a874c96e-4ff8-4eed-9440-4174845deba4: заполнены название, тест, номер,
порог 70, товарная группа «Настольные игры»; содержание намеренно
невалидно — один вопрос fb0841d8-… с единственным вариантом ответа
36e39c8c-… (критерий ValidateContent: минимум два варианта ответа
на вопрос).

Хронология:

- 25.12 00:00:24Z — PR11_EMPLOYEE направил версию на согласование:
  ON_APPROVAL, виза fc283f0c-da28-41eb-995e-4a024806d8a4 (r34).
- 25.12 00:03:21Z — PR11_OWNER утвердил визу: статус Положительная,
  установил PR11 Владелец ProfIT (r35).
- 25.12 00:03:21→00:03:22Z — ChuPR12PublishApproved Completed.
  ApplyDecision: ValidateContent вернул «У каждого вопроса должно быть
  минимум два варианта ответа» → вызван ReturnDraft вместо Publish.
- Итог: версия DRAFT, ChuPublishedAt пуст, ChuApprovalRequestedAt
  очищен (r36). Создана задача 18efe873-b67f-4d27-afdc-47cd920218de
  «PR12 Доработать версию: PR12_EVIDENCE_CONTENT_CHECK», ответственный
  PR11 Сотрудник ProfIT, Notes: «PR12. Версия: a874c96e-…. Причина:
  У каждого вопроса должно быть минимум два варианта ответа» (r37;
  текст Notes подтвержден запросом к Activity — в карточке поле
  «Примечания» не отображается, см. ограничения).

Публикация не состоялась, причина зафиксирована в задаче доработки —
критерий прогона выполнен.

## 4. Повторный цикл после доработки

Версия PR12_EVIDENCE_REWORK v17, Id
dc3e27e7-8629-4582-ad64-6245c645bc29 (вопрос 8c56818c-…, два варианта
ответа).

| Этап | Время (UTC) | Факт | Доказательство |
|---|---|---|---|
| 1. Направление на согласование | 25.12 00:05:23 | ON_APPROVAL, виза c352da59-e788-4597-8b58-683f93d10004 | r38 |
| 2. Отклонение визы | 25.12 00:09:55 | PR11_OWNER: статус Отрицательная, комментарий «PR12: вернуть на доработку — исправить формулировку вопроса» | r39, r40 |
| 3. Возврат в DRAFT | 25.12 00:09:58–59 | ChuPR12ReturnRejected Completed → DRAFT; задача cf95650e-e0f6-4e85-918a-065c2a9dca87 «PR12 Доработать версию: PR12_EVIDENCE_REWORK», Notes содержит комментарий визы как причину | r41 |
| 4. Доработка | 25.12 ~00:10 | PR11_EMPLOYEE изменил текст вопроса (UpdateQuery ChuTestQuestion, rowsAffected = 1) | протокол |
| 5. Повторное согласование | 25.12 00:11:11 | ON_APPROVAL, виза c6f01ba1-ab7c-4d4b-8aed-cf4cd2043c80 | r42 |
| 6. Утверждение и публикация | 25.12 00:12:31–32 | виза Положительная (r43); ChuPR12PublishApproved Completed → PUBLISHED, ChuPublishedAt 2026-12-25T00:12:32Z | r44 |

Полный цикл «отклонение → доработка → повторное согласование →
публикация» пройден, оба состояния (DRAFT после отклонения и PUBLISHED
после повторного утверждения) зафиксированы.

## 5. Файлы доказательств

Снимки в docs/pr10-bpm/images/p12/ (сквозная нумерация r27–r44,
описание в README каталога):

- r27–r29 — попытка ручной смены статуса сотрудником: справочник
  статусов, выбор PUBLISHED, диалог отказа.
- r30–r31 — карточка черновика в сеансе сотрудника и меню «Действия»:
  доступных ручных переходов статуса нет.
- r32–r33 — виза и карточка PUBLISHED версии PR12_EVIDENCE_BYPASS
  (допустимый путь, прогон 1).
- r34–r37 — прогон 2: виза к утверждению, положительная виза,
  карточка DRAFT после возврата, задача доработки.
- r38–r41 — прогон 3, этапы отклонения: виза к отклонению, заполненный
  комментарий, отрицательная виза, задача доработки.
- r42–r44 — прогон 3, этапы повторного согласования: виза к
  утверждению, положительная виза, карточка PUBLISHED.
  Кадр r42 переснят 25.12.2026 взамен побайтового дубликата r38:
  вкладка «Визы» карточки PR12_EVIDENCE_REWORK с двумя строками виз
  двух циклов согласования одной записи (отклоненная c352da59
  и утвержденная c6f01ba1), версия в состоянии PUBLISHED
  с датой публикации.
- r45 — страница согласования PR12_EVIDENCE_BYPASS с кнопками
  «Утвердить»/«Отклонить» (допустимый путь, прогон 1).

Данные прогонов (ответы сервисов, строки SysProcessLog, Activity,
ChuTestVersionVisa) зафиксированы в протоколе выше; скриншоты r08–r26
предыдущих этапов не перезаписывались.

## 6. Оставшиеся ограничения

- Поле Notes задачи «PR12 Доработать версию» содержит причину возврата
  (текст ValidateContent либо комментарий визы), но в карточке Activity
  раздел «Примечания» это значение не отображает — у OWNER и EMPLOYEE
  поле пустое. Причина подтверждена прямым запросом к данным; UI-вывод
  поля Notes не работает, на логику процесса не влияет.
- В журнале SysProcessLog экземпляры ChuPR12RequestApproval созданы от
  имени системного контакта (Supervisor): запуск по сигналу выполняется
  в доверенном контексте. Смена статуса при этом выполняется именно
  экземплярами процессов ChuPR12*, что подтверждено журналом.
- EntityDataService.svc на стенде отсутствует (HTTP 404); прямая запись
  проверена эквивалентными вызовами DataService InsertQuery/UpdateQuery
  и сервисными методами ChuProfITSecurityService.
- В карточке визы поле «Состояние» отображает «Отменена» для всех
  решенных виз (и положительных, и отрицательной); по данным
  IsCanceled = false. На принятие решения процессом не влияет —
  Decision() проверяет Status визы и IsCanceled.
- Критерий проверки содержания реализован только в
  ChuPR12Workflow.ValidateContent: товарная группа, порог > 0,
  минимум один вопрос, текст вопроса, минимум два варианта ответа,
  текст каждого варианта, наличие корректного варианта. Проверки
  файловых вложений и иные правила в процессе отсутствуют.
- Переход PUBLISHED → ARCHIVED реализован (ArchiveTestVersion, только
  из PUBLISHED), но на evidence-версиях не прогонялся, чтобы сохранить
  их состояние; отказ на не-PUBLISHED зафиксирован.
- PR12_EVIDENCE_CONTENT_CHECK намеренно оставлена в DRAFT с
  невалидным содержанием, PR12_EVIDENCE_UIEDIT — в DRAFT; обе сохранены
  как доказательства и не удалялись.
- В библиотеке процессов остаются Running-экземпляры кейса
  ChuPR12TestVersionCase (дизайн-артефакт, не бизнес-процесс); на
  переходы статуса они не влияют.
