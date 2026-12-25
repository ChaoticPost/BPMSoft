# Правила работы с репозиторием BPMSoft

## Проверка Typst-документов

- ПР7: `cd docs/pr7-reporting && typst compile profit-reporting-practice7.typ profit-reporting-practice7.pdf`
- ПР9: `cd docs/pr9-roles && typst compile profit-roles-practice9.typ profit-roles-practice9.pdf`
- ПР10: `cd docs/pr10-bpm && typst compile profit-bpm-practice10.typ profit-bpm-practice10.pdf`
- ПР11: `cd docs/pr11-dashboards && typst compile profit-dashboards-practice11.typ profit-dashboards-practice11.pdf`
- PlantUML: `plantuml -checkonly docs/pr7-reporting/diagrams/profit-rpt-processing-map.puml docs/pr7-reporting/diagrams/profit-rpt-aggregate-domain.puml`

## Стиль отчетов

- В переработанных отчетах ПР7/ПР11 не использовать длинные и средние тире (`—`, `–`) в исходном `.typ`-тексте.
- Избегать одиночных противительных союзов «а» и «но»; переписывать фразу естественным образом, а не механически.
- Проверять последовательную нумерацию таблиц и визуально просматривать ключевые страницы PDF после сборки.

## Доказательность стенда

- Нельзя объявлять пункт стенда закрытым без прямого доказательства: протокола, снимка или результата запроса.
- Старые снимки первого прототипа нельзя использовать как доказательство нового состояния данных или конфигурации.
- Если снимок доказывает только карточку записи, это ограничение должно быть прямо указано в подписи.
- Прямое чтение из сеанса `Supervisor` не является проверкой прав ролей `OWNER`, `EMPLOYEE` или пользователя без роли.
