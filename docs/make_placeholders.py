#!/usr/bin/env python3
"""Генератор placeholder-скриншотов для отчётов ПР12/ПР13.

Каждый placeholder — это серый прямоугольник с именем файла и точной инструкцией,
что нужно снять на стенде. После настройки стенда замените файлы реальными
скриншотами с ТЕМИ ЖЕ именами и пересоберите отчёт командой typst compile.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

FONT_PATHS = [
    "/System/Library/Fonts/Supplemental/Arial.ttf",
    "/System/Library/Fonts/Helvetica.ttc",
]
def font(size):
    for fp in FONT_PATHS:
        try:
            return ImageFont.truetype(fp, size)
        except Exception:
            continue
    return ImageFont.load_default()

P12 = {
"p12-01.png": "Мастер раздела «Версии тестов» (ChuTestVersion) с включённым переключателем «Доступно визирование в разделе»",
"p12-02.png": "Справочник ChuTestVersionStatus: четыре значения DRAFT, ON_APPROVAL, PUBLISHED, ARCHIVED",
"p12-03.png": "Дизайнер кейса «Жизненный цикл версии теста ProfIT»: стадии DRAFT → ON_APPROVAL → PUBLISHED → ARCHIVED и переходы",
"p12-04.png": "Запись версии теста с лентой стадий кейса на странице",
"p12-05.png": "Список бизнес-правил страницы версии теста (БПР-1…БПР-4)",
"p12-06.png": "Настройка бизнес-правила БПР-1: статус не DRAFT → поля недоступны для редактирования",
"p12-07.png": "Настройка бизнес-правила БПР-2: статус ON_APPROVAL → группа и порог обязательны",
"p12-08.png": "Форма записи в статусе DRAFT: поле ChuPublishedAt скрыто (действие БПР-3)",
"p12-09.png": "Форма записи в статусе ON_APPROVAL: поля заблокированы, группа и порог обязательны",
"p12-10.png": "Схема бизнес-процесса БП-1 «PR12. Согласование и публикация версии теста» в дизайнере процессов",
"p12-11.png": "Параметры стартового сигнала БП-1: изменение ChuTestVersion, колонка ChuStatus = ON_APPROVAL",
"p12-12.png": "Параметры элемента визирования в БП-1: визирующий — роль ProfIT OWNER, цель визы",
"p12-13.png": "Схема бизнес-процесса БП-2 «PR12. Контроль архивации версии теста»",
"p12-14.png": "Журнал бизнес-процессов: успешные запуски БП-1/БП-2 без ошибок",
"p12-15.png": "Виза на согласование в центре уведомлений владельца (сеанс OWNER)",
"p12-16.png": "Вкладка «Визы» на странице версии теста после утверждения",
"p12-17.png": "Версия после утверждения: статус PUBLISHED, заполненная дата публикации",
"p12-18.png": "Отклонение: виза отклонена владельцем с комментарием",
"p12-19.png": "Возврат в DRAFT и активность «Исправить версию теста» у автора",
"p12-20.png": "Форма версии ON_APPROVAL в сеансе EMPLOYEE: поля недоступны для редактирования",
}

P13 = {
"p13-01.png": "Дашборд «ProfIT. Статусы и выдача» целиком: 7 виджетов, все заполнены данными",
"p13-02.png": "Дашборд «ProfIT. Активация когорт» целиком: 6 виджетов, все заполнены данными",
"p13-03.png": "Конструктор новой круговой диаграммы «Доля источников GAME/TEST»: объект, функция, группировка, фильтр",
"p13-04.png": "Круговая диаграмма «Доля источников» с данными на дашборде",
"p13-05.png": "Права дашборда: чтение для ProfIT OWNER, роль ProfIT EMPLOYEE не добавлена",
"p13-06.png": "Вид дашбордов в сеансе владельца ProfIT_RPT_OWNER",
"p13-07.png": "Раздел в сеансе сотрудника ProfIT_RPT_EMPLOYEE: управленческие дашборды отсутствуют",
"p13-08.png": "Реакция дашборда на фильтр раздела: показатель выданных меняется с 12 на 4",
}

def wrap(draw, text, fnt, width):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if draw.textlength(t, font=fnt) <= width:
            cur = t
        else:
            lines.append(cur); cur = w
    if cur: lines.append(cur)
    return lines

def make(path, fname, text):
    W, H = 1500, 700
    im = Image.new("RGB", (W, H), "#F4F5F7")
    d = ImageDraw.Draw(im)
    for x in range(0, W, 24):
        d.line([(x, 0), (min(x+12, W), 0)], fill="#9AA3AF", width=3)
        d.line([(x, H-3), (min(x+12, W), H-3)], fill="#9AA3AF", width=3)
    for y in range(0, H, 24):
        d.line([(0, y), (0, min(y+12, H))], fill="#9AA3AF", width=3)
        d.line([(W-3, y), (W-3, min(y+12, H))], fill="#9AA3AF", width=3)
    f_big, f_txt, f_small = font(64), font(40), font(30)
    d.text((60, 60), "ЗАМЕНИТЬ СКРИНШОТОМ СТЕНДА", font=f_big, fill="#B45309")
    d.text((60, 170), f"Файл: {fname}", font=f_txt, fill="#1F2937")
    y = 250
    for line in wrap(d, "Что снять: " + text, f_small, W - 120):
        d.text((60, y), line, font=f_small, fill="#374151")
        y += 44
    y += 20
    for line in wrap(d, "После настройки стенда сохраните реальный скриншот под этим же именем поверх файла и пересоберите отчёт: typst compile", f_small, W - 120):
        d.text((60, y), line, font=f_small, fill="#6B7280")
        y += 44
    im.save(path / fname)
    print("placeholder:", fname)

base = Path("/Users/daria/Code/Projects/BPMSoft/docs")
for fname, txt in P12.items():
    make(base / "pr12-bpm/images/p12", fname, txt)
for fname, txt in P13.items():
    make(base / "pr13-dashboards/images/p13", fname, txt)
print("done")
