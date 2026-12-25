# Стендовый протокол практической работы №11 — 2026-12-25

Стенд: `https://study-mirea389.cloudbpm.ru`, проект ProfIT, пакет Chugunova_package.
Дата проверок: 25.12.2026. Режим: read-only по отношению к ролевой модели; временные
записи `PR11_CLOSEOUT_*` создавались и удалялись в ходе проб.

Пароли, cookies, токены и персональные данные в протокол не включены. Идентичность
сеансов подтверждалась ответом `UserInfoService.svc/GetCurrentUserInfo`, вызванным
из контекста соответствующего браузерного сеанса.

## 1. Инвентаризация пользователей и процессов ChuPR12*

### 1.1. Пользователи (запрос `SysAdminUnit`, Supervisor)

| Логин | Id | Тип | Active | ConnectionType | Контакт | Группы/роли (SysUserInRole) |
|---|---|---|---|---|---|---|
| PR11_OWNER | 706b9c1c-e3a9-48d8-a572-602740588fec | User | да | 0 (внутренний) | PR11 Владелец ProfIT | ProfIT OWNER |
| PR11_EMPLOYEE | a665e921-b32c-40c6-9b31-e19857a73fed | User | да | 0 | PR11 Сотрудник ProfIT | ProfIT EMPLOYEE |
| PR11_NO_ROLE | bfc1934a-65ff-4ea0-aec0-728d2e7f4b82 | User | да | 0 | PR11 Без проектной роли | только «Все сотрудники» |
| ProfIT_PORTAL_DEMO | 5d61ae7f-6515-4054-935e-d5e6185ab0eb | User | да | 1 (портальный) | PR11 Демонстрация портала | только «Все пользователи портала» |
| Supervisor | 7f3b869f-34f3-4f20-ab4d-7480a5fdf647 | User | да | 0 | контакт администратора | Системные администраторы, Все сотрудники |

Дополнительно: у всех записей `ForceChangePassword=false`, `PasswordExpireDate`
≈ 17.04.2027, `Email` пуст, `LoginAttemptCount` 0–1. Пользователь не состоит
одновременно в ProfIT OWNER и ProfIT EMPLOYEE (SysUserInRole, 6 строк).
Роли ProfIT OWNER и ProfIT EMPLOYEE имеют родительскую группу «Все сотрудники».

Раздел «Пользователи»: фильтр `PR11` показывает три внутренние записи
(`fix11-ev-01-users-pr11-grid.png`). ProfIT_PORTAL_DEMO живет в той же модели
SysAdminUnit, но не попадает в фильтр по логину портала как внутренний пользователь;
карточка открывается прямым URL и показывает портальную учетную запись
(`fix11-ev-05-user-PORTAL_DEMO-card-roles.png`).

### 1.2. Лицензирование

- `SysLicPackage`, `SysLicUser`, `SysLic` — 0 строк каждая.
- `GetAvailableLicPackages` возвращает `[]` для всех пяти сеансов
  (PR11_OWNER, PR11_EMPLOYEE, PR11_NO_ROLE, ProfIT_PORTAL_DEMO, Supervisor).
- Вкладка «Лицензии» карточек пользователей пуста
  (`fix11-ev-06…09-*-licenses.png`).

Вывод: развертывание не требует и не позволяет назначить именной тип лицензии
штатными средствами; лицензии не управляются из этого контура. Успешный вход
не считается доказательством именного лицензирования — оно на стенде отсутствует.

### 1.3. Процессы ChuPR12* (запрос `SysSchema`, ManagerName=ProcessSchemaManager)

| Name | Id | Caption |
|---|---|---|
| ChuPR12RequestApproval | 1abc9e96-106e-4c88-aac3-728db6ba9070 | PR12 Направление версии на визирование OWNER |
| ChuPR12ReturnRejected | bc293afd-dca9-4de0-89c0-9ee22958c4d1 | PR12 Возврат отклонённой версии и задача сотруднику |
| ChuPR12PublishApproved | 0e5a8ba0-4ae9-499c-9dd5-db9f2efe8333 | PR12 Публикация после положительной визы |

Все три — процессные схемы пакета Chugunova_package. В разделе «Библиотека
процессов» (VwProcessLib) они не отображаются как запускаемые из библиотеки:
SelectQuery по VwProcessLib возвращает только системные процессы; ChuPR12*
стартуют по сигналам внутри контура визирования (это соответствует их роли
в ПР12).

`ProcessEngineService.svc/{name}/Execute` возвращает HTTP 400 «Request Error»
для всех проверенных сеансов, включая Supervisor — формат полезной нагрузки
сервиса на стенде не воспроизведен, поэтому ручной запуск ни для кого не
подтвержден (см. раздел 7).

## 2. Видимость ProfIT_PORTAL_DEMO (вариант 2)

Общий нефильтрованный список пользователей в одном кадре со всеми четырьмя
записями не получен: внутренний раздел «Пользователи» фильтрует портальную
учетную запись иначе. Предоставлено эквивалентное доказательство:

1. Пользователь существует и активен: SysAdminUnit Id 5d61ae7f-…,
   `Active=true`, `SysAdminUnitTypeValue=4` (пользователь), `ConnectionType=1`
   (портальный тип подключения), контакт «PR11 Демонстрация портала», Email пуст.
2. Членство: SysUserInRole → «Все пользователи портала» (и только она из
   проектных/системных групп).
3. Та же учетная запись подтверждена портальным сеансом: вход под
   ProfIT_PORTAL_DEMO → `GetCurrentUserInfo` возвращает `isSSP=true`,
   `id=5d61ae7f-…`, `contactName="PR11 Демонстрация портала"`
   (`fix11-ev-20-portal-home.png`, `fix11-ev-22-portal-profile-card.png`).

Итог: вариант 2 выполнен — пользователь портальный, активен, входит в
«Все пользователи портала», контакт не содержит реальных персональных данных.

## 3. Матрица сеансов

Для каждого сеанса выполнен вход (Login Code=0), затем из контекста браузера
вызван `POST /0/ServiceModel/UserInfoService.svc/GetCurrentUserInfo`
(fetch credentials:include, заголовок BPMCSRF), затем открыт целевой раздел.

| Сеанс | userInfo.id | contactName | isSSP | Целевой раздел | Результат | Артефакты |
|---|---|---|---|---|---|---|
| PR11_OWNER | 706b9c1c-… | PR11 Владелец ProfIT | false | ChuTestVersion section | раздел открыт, меню проекта + список версий | fix11-ev-10, fix11-ev-11 |
| PR11_EMPLOYEE | a665e921-… | PR11 Сотрудник ProfIT | false | ChuTestVersion section | раздел открыт, грид версий (15 строк) | fix11-ev-12, fix11-ev-13 |
| PR11_NO_ROLE | bfc1934a-… | PR11 Без проектной роли | false | ChuPurchase section | отказ/пустой раздел; VwProcessLib — отказ | fix11-ev-14, fix11-ev-15, fix11-ev-16 |
| ProfIT_PORTAL_DEMO | 5d61ae7f-… | PR11 Демонстрация портала | true | PortalMainPage | портальное меню, профиль, БЗ | fix11-ev-20…26 |

Полные ответы GetCurrentUserInfo сохранены в `/tmp/pr11_session_userinfo.json`
(внутренние сеансы) и `/tmp/pr11_portal_userinfo.json` (портальный сеанс);
ключевые поля продублированы в таблице. Связка «сеанс → раздел» подтверждена
парой кадров: домашний экран сеанса + целевой раздел (один браузерный контекст,
один логин). Шапка BPMSoft не всегда показывает логин в `innerText`, поэтому
атрибуция выполнена через GetCurrentUserInfo того же сеанса — это указано как
ограничение визуальной атрибуции, но не как пробел в доказательстве.

## 4. Аудит CanRunBusinessProcesses

### 4.1. Операция и грантополучатели

Операция `Can run business processes`, Id `3a2022af-03c8-4978-9f50-e8ef85198461`.
Грантополучатели (SysAdminOperationGrantee, позиция = приоритет, меньше = выше):

| Грантополучатель | can | position |
|---|---|---|
| Системные администраторы | true | -1 |
| ProfIT EMPLOYEE | false | 0 |
| ProfIT OWNER | false | 1 |
| Аудитор ИБ | false | 2 |
| Developer | true | 3 |
| Administrator | true | 4 |
| Все сотрудники | true | 5 |
| Все пользователи портала | true | 6 |

Эффективное значение CanRunBusinessProcesses по сеансу (SysAdminOperation +
разрешение грантополучателей): PR11_OWNER=false, PR11_EMPLOYEE=false,
PR11_NO_ROLE=true (наследует от «Все сотрудники»), ProfIT_PORTAL_DEMO=true
(от «Все пользователи портала»), Supervisor=true. Проектные роли явно НЕ имеют
глобального запуска процессов — это прямое подтверждение аудитом грантов.

### 4.2. Матрица P-01…P-08 и глобальных операций

CanExecute по 16 операциям (8 проектных P-01…P-08 + 8 системных):

| Операция | OWNER | EMPLOYEE | NO_ROLE | PORTAL_DEMO | Supervisor |
|---|---|---|---|---|---|
| TOURNAMENT_MANAGE | true | true | false | false | true |
| TEST_MANAGE | true | true | false | false | true |
| CATALOG_MANAGE | true | true | false | false | true |
| PROMO_ISSUE_VIEW | true | true | false | false | true |
| PROMO_CANCEL | true | false | false | false | true |
| REPORT_VIEW | true | false | false | false | true |
| ROLE_MANAGE | true | false | false | false | true |
| ACCOUNT_DEACTIVATE | true | false | false | false | true |
| CanManageUsers | false | false | false | false | true |
| CanManageSolution | false | false | false | false | true |
| CanImportFromExcel | false | false | false | false | true |
| CanExportGrid | false | false | false | false | true |
| CanRunBusinessProcesses | false | false | true | true | true |
| CanManageAdministration | false | false | false | false | true |
| CanManageProcessDesign | false | false | false | false | true |
| CanManageLicUsers | false | false | false | false | true |

Итог: OWNER получает все восемь проектных полномочий; EMPLOYEE — первые четыре;
проектные роли не получают глобальное администрирование, управление
пользователями, общий импорт/экспорт и запуск всех процессов. NO_ROLE и
портальный пользователь не имеют ни одной проектной операции.

### 4.3. Попытка запуска ChuPR12* из сеанса NO_ROLE

- UI: раздел «Библиотека процессов» для PR11_NO_ROLE — отказ
  (`fix11-ev-16-no-role-processlib-denial.png`); проектные разделы
  (ChuPurchase) — отказ (`fix11-ev-15-no-role-purchase-denial.png`).
- Машинно: `ProcessEngineService.svc/{ChuPR12*}/Execute` → HTTP 400
  «Request Error» для всех сеансов включая Supervisor (формат payload не
  воспроизведен; см. раздел 7). Проверка прав подтверждена через CanExecute:
  все P-01…P-08 для NO_ROLE = false, CanRunBusinessProcesses не дает доступа
  к проектным операциям.
- Побочных эффектов не было: процесс не стартовал ни у кого.

## 5. ChuPurchase и Product

### 5.1. ChuPurchase (объект «Покупки»)

GetAdministratedObject (Supervisor): `administratedByOperations=true`,
`administratedByColumns=true`, `administratedByRecords=true`.

Права на операции (entitySchemaOperationsRights):

| Роль | position | Read | Append | Edit | Delete |
|---|---|---|---|---|---|
| Системные администраторы | 0 | + | + | + | + |
| ProfIT OWNER | 1 | + | − | − | − |
| ProfIT EMPLOYEE | 2 | + | − | − | − |
| Все сотрудники | 3 | − | − | − | − |
| Все пользователи портала | 4 | − | − | − | − |

Права на записи по умолчанию (entitySchemaRecordDefRights) — это и есть
реализация «по автору записи»:

| Автор записи | Получатель | read | edit | delete |
|---|---|---|---|---|
| Все сотрудники | Системные администраторы | 2 | 2 | 2 |
| Все сотрудники | ProfIT EMPLOYEE | 1 | 0 | 0 |
| Все сотрудники | ProfIT OWNER | 1 | 0 | 0 |

Колонки: настроено 14 колоночных прав. Пример: «Итоговая сумма»,
«Сумма до скидки», «Сумма скидки», «Дата покупки», «Промокод», «Заметки» —
уровень 1 (чтение) для ProfIT OWNER/EMPLOYEE и уровень 2 для системных
администраторов; служебные колонки (Id, даты, «Создал», «Изменил») —
уровень 1 для проектных ролей, 2 для администраторов.

Конфигурации прав на записи (SysChuPurchaseRight через
`POST /rest/RightsService/GetRecordRights`): TEST_PR6 Покупка,
TEST_PR6_UI_ChuPurchase, TEST_PR8 Покупка контроль — все выдают OWNER/EMPLOYEE
чтение (Operation 0, RightLevel 1); TEST_PR8 Покупка контроль дополнительно
дает Supervisor и «Системные администраторы» полный доступ (RightLevel 2,
операции 0–2).

Живая проба на временной записи `PR11_CLOSEOUT_purchase_859cb80a`
(Id 57e916b2-…, создана Supervisor через OData, удалена после проверки):
GetRecordRights → Supervisor/Сист.админы RightLevel 2 (операции 0–2),
OWNER/EMPLOYEE RightLevel 1 (операция 0). SelectQuery по Id: OWNER=1 строка,
EMPLOYEE=1 строка, NO_ROLE=0 строк, Supervisor=1 строка. После DELETE
прав на запись не осталось. Pass.

### 5.2. Product (объект «Продукт»)

GetAdministratedObject: `administratedByOperations=true`,
`administratedByColumns=false`, `administratedByRecords=false`.

Права на операции:

| Роль | position | Read | Append | Edit | Delete |
|---|---|---|---|---|---|
| Системные администраторы | 0 | + | + | + | + |
| ProfIT OWNER | 1 | + | + | + | + |
| ProfIT EMPLOYEE | 2 | + | + | + | − |
| Все сотрудники | 3 | + | + | + | + |
| Все пользователи портала | 4 | + | − | − | − |

Матрица соответствует отчёту (OWNER CRUD, EMPLOYEE CRU). Однако фактические
OData-пробы показывают ограничение уровня сервера:

| Проба | OWNER | EMPLOYEE |
|---|---|---|
| SELECT /odata/Product | 200, записи возвращаются | 200, записи возвращаются |
| POST /odata/Product | HTTP 500 SecurityException | HTTP 500 SecurityException |
| PATCH /odata/Product(<id>) | HTTP 500 SecurityException | HTTP 500 SecurityException |
| DELETE /odata/Product(<id>) | HTTP 500 SecurityException | HTTP 500 SecurityException |

Текст ошибки: `System.Security.SecurityException: ProfIT: изменение чужого
каталога недоступно роли ProfIT` (контроллер GenericODataController). Это
кастомная серверная проверка владельца каталога (механизм ПР8), независимая
от объектных прав. Временная запись `PR11_CLOSEOUT_product_3199d4b4`
(Id f1378785-…, создана Supervisor, удалена после проверки).

Вывод: объектная матрица прав Product соответствует заявленной, но запись
через OData для OWNER/EMPLOYEE фактически блокируется проверкой каталога —
формулировку отчета нужно уточнить (см. раздел «Итоги»).

### 5.3. Сводка pass/fail

| Проверка | Ожидалось | Фактически | Итог |
|---|---|---|---|
| ChuPurchase: режимы операций/записей/колонок | настроены и видны | ops+records+columns=true, матрицы выше | pass |
| ChuPurchase: раздача по автору | author→grantee матрица | entitySchemaRecordDefRights author=Все сотрудники | pass |
| ChuPurchase: чтение у проектных ролей | OWNER/EMPLOYEE читают | живая проба: 1 строка у каждого, NO_ROLE=0 | pass |
| ChuPurchase: NO_ROLE не читает | отказ | 0 строк, раздел недоступен | pass |
| Product: объектная матрица | OWNER CRUD, EMPLOYEE CRU | соответствует | pass (матрица) |
| Product: фактическая запись | CRUD работает | HTTP 500 ProfIT SecurityException у OWNER/EMPLOYEE | отклонение — см. итоги |

## 6. Файлы доказательств

Все новые снимки в `docs/pr11-roles/images/p11/`:

- fix11-ev-01-users-pr11-grid.png — раздел «Пользователи», фильтр PR11
- fix11-ev-02-user-PR11_OWNER-card-roles.png — карточка PR11_OWNER, роли
- fix11-ev-03-user-PR11_EMPLOYEE-card-roles.png — карточка PR11_EMPLOYEE, роли
- fix11-ev-04-user-PR11_NO_ROLE-card-roles.png — карточка PR11_NO_ROLE, роли
- fix11-ev-05-user-PORTAL_DEMO-card-roles.png — карточка ProfIT_PORTAL_DEMO
- fix11-ev-06…09-user-*-licenses.png — вкладка «Лицензии» карточек (пусто)
- fix11-ev-10-owner-home.png — домашний экран сеанса PR11_OWNER
- fix11-ev-11-owner-testversion.png — раздел «Версии онлайн-тестов», OWNER
- fix11-ev-12-employee-home.png — домашний экран сеанса PR11_EMPLOYEE
- fix11-ev-13-employee-testversion.png — раздел «Версии онлайн-тестов», EMPLOYEE
- fix11-ev-14-no-role-home.png — домашний экран сеанса PR11_NO_ROLE
- fix11-ev-15-no-role-purchase-denial.png — отказ в разделе «Покупки», NO_ROLE
- fix11-ev-16-no-role-processlib-denial.png — отказ в «Библиотеке процессов», NO_ROLE
- fix11-ev-20-portal-home.png — портальная главная ProfIT_PORTAL_DEMO
- fix11-ev-21-portal-profile-menu.png — меню профиля портального пользователя
- fix11-ev-22-portal-profile-card.png — карточка портального контакта
- fix11-ev-23-portal-kb-list.png — список базы знаний портала
- fix11-ev-24-portal-kb-article.png — статья «ProfIT: опубликованный каталог» с iframe
- fix11-ev-25-portal-denial-processlib.png — редирект при входе в VwProcessLib
- fix11-ev-26-portal-denial-product.png — редирект при входе в ProductSectionV2

Машинные данные (не файлы репозитория, выдержки в разделах выше):
`/tmp/pr11_users_all5.json`, `/tmp/pr11_user_in_role.json`,
`/tmp/pr11_session_userinfo.json`, `/tmp/pr11_portal_userinfo.json`,
`/tmp/pr11_can_execute_ops.json`, `/tmp/pr11_chupr12_processes.json`,
`/tmp/pr11_record_rights.json`, `/tmp/pr11_rights.json`,
`/tmp/pr11_license_inventory.json`, `/tmp/pr11_administrated_rights.json`.

## 7. Оставшиеся ограничения

1. SSP-портал: портальный контур работает в SSP-режиме (isSSP=true); заказная
   проекция ChuPR11PortalCatalog в списке разрешений SSP штатно не
   регистрируется — ограничение уровня вендора, обход не выполнялся.
2. Лицензирование: менеджер лицензий пуст, `GetAvailableLicPackages=[]` для
   всех сеансов — именное назначение типа лицензии на стенде невозможно.
3. ProcessEngineService Execute: HTTP 400 «Request Error» для всех сеансов
   включая Supervisor — формат payload не воспроизведен, ручной запуск
   ChuPR12* не проверялся; права подтверждены через CanExecute и отказ UI.
4. Product: объектные права OWNER=CRUD/EMPLOYEE=CRU подтверждены, но OData
   POST/PATCH/DELETE возвращают HTTP 500 `SecurityException` «ProfIT: изменение
   чужого каталога недоступно роли ProfIT» — кастомная проверка владельца
   каталога блокирует запись независимо от прав объекта.
5. Атрибуция сеанса: логин пользователя не всегда виден в шапке UI; сеанс
   атрибутирован через GetCurrentUserInfo того же браузерного контекста.
6. ChuPurchase «по автору»: механизм подтвержден как entitySchemaRecordDefRights
   (authorSysAdminUnit=Все сотрудники → grantees) + конфигурации
   SysChuPurchaseRight; отдельный фильтр «только свои записи» в правах записей
   не обнаружен — EMPLOYEE читает записи, созданные любым сотрудником
   (включая Supervisor), что шире формулировки «по автору». Требует правки
   формулировки отчета.

## Сводная таблица проверок

| № | Проверка | Учетная запись | Ожидалось | Фактически | Артефакт | Правка отчета |
|---|---|---|---|---|---|---|
| 1 | Пользователи PR11_*/портал | Supervisor | 4 записи, портал отдельно/в модели | 5 записей SysAdminUnit, PORTAL_DEMO активен, ConnectionType=1 | §1.1, fix11-ev-01, 05 | нет |
| 2 | Процессы ChuPR12* | Supervisor | 3 схемы в метаданных | 3 ProcessSchemaManager схемы; в VwProcessLib не запускаемые | §1.3 | нет |
| 3 | CanRunBusinessProcesses | Supervisor | аудит грантов | OWNER/EMPLOYEE=false, NO_ROLE/PORTAL_DEMO=true (наследование), гранты явные | §4.1 | нет |
| 4 | Видимость PORTAL_DEMO | PORTAL_DEMO | вариант 1 или 2 | вариант 2: isSSP=true, профиль, портальное меню | §2, fix11-ev-20…26 | нет |
| 5 | Идентичность сеансов | все 4 | GetCurrentUserInfo + раздел | id/contactName/isSSP совпали, разделы открыты/отклонены | §3 | нет |
| 6 | NO_ROLE: библиотека процессов | PR11_NO_ROLE | недоступна | отказ UI + CanExecute P-01..P-08=false | fix11-ev-16 | нет |
| 7 | Execute ChuPR12* | NO_ROLE/OWNER/EMPLOYEE | отказ или запуск | HTTP 400 у всех, включая Supervisor | §4.3, §7.3 | зафиксировать ограничение |
| 8 | ChuPurchase права | OWNER/EMPLOYEE/NO_ROLE | чтение у ролей, отказ у NO_ROLE | живая проба: 1/1/0 строк; def rights по автору | §5.1 | уточнить «по автору» |
| 9 | Product права | OWNER/EMPLOYEE | owner CRUD, employee CRU | матрица соответствует; запись блокируется SecurityException | §5.2 | уточнить факт записи |
| 10 | Колонки | OWNER/EMPLOYEE | 2–3 примера | Итоговая сумма/Статус версии/Успешная попытка уровни 1–2 | §5.1, §5.2 | нет |
| 11 | Лицензии | все | факты по лицензированию | SysLic*=0, пакетов нет — ограничение | §1.2, fix11-ev-06…09 | указать ограничение |

## Итоги

1. Закрыто полностью: инвентаризация пользователей и членства в ролях;
   CanRunBusinessProcesses (гранты + CanExecute + отказ NO_ROLE в UI);
   видимость ProfIT_PORTAL_DEMO (вариант 2, портальная сессия с isSSP=true);
   идентичность сеансов через GetCurrentUserInfo; ChuPurchase (матрицы прав
   операций/записей/колонок + живая проба чтения/отказа).
2. Закрыто только доказательно: Product — объектная матрица подтверждена,
   но фактическая запись OWNER/EMPLOYEE блокируется кастомной проверкой
   каталога (HTTP 500 SecurityException); ручной запуск ChuPR12* не проверен
   (Execute HTTP 400 у всех, включая Supervisor) — права подтверждены косвенно.
3. Невозможно закрыть на стенде: именное лицензирование (менеджер лицензий
   пуст, пакетов нет); штатная регистрация ChuPR11PortalCatalog в SSP;
   скриншот общего списка всех 4 пользователей в одном кадре (портальный
   пользователь фильтруется иначе).
4. Правки отчета: (а) Product — заменить «owner CRUD / employee CRU» на
   «объектные права owner CRUD / employee CRU; фактическая запись через OData
   блокируется проверкой владельца каталога (ProfIT SecurityException)»;
   (б) ChuPurchase «по автору» — уточнить, что механизм = record def rights
   (автор «Все сотрудники» → получатели) + конфигурации прав на записи,
   отдельного фильтра «только свои записи» нет; (в) лицензирование —
   указать, что на стенде лицензии не назначаются (пустой менеджер,
   GetAvailableLicPackages=[]); (г) ChuPR12* — указать, что ручной запуск
   не предусмотрен/не проверяем (сигнальный старт, Execute недоступен).
