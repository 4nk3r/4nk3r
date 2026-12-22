"""Инструкции для нейросетей. Перечень параметров строится по model.SPEC."""

from __future__ import annotations

from . import drawing, model

EXAMPLES = (
    '''{
  "name": "Неоновый круг",
  "params": {
    "color": "#00e5ff",
    "ring_on": true, "ring_radius": 14, "ring_thickness": 2,
    "ring_segments": 4, "ring_fill": 70, "ring_rotation": 45,
    "dot_on": true, "dot_size": 3, "dot_color": "#ff2d55",
    "glow_on": true, "glow_size": 5, "glow_opacity": 40
  }
}''',
    '''{
  "name": "Пиксельный ромб",
  "params": {"color": "#ffe600", "draw_c1": "#ffffff", "outline_on": true},
  "draw": {
    "center": "pixel",
    "symmetry": "quad",
    "shapes": [
      {"type": "line", "from": [0, 9], "to": [9, 0], "color": 0},
      {"type": "line", "from": [0, 5], "to": [0, 7], "color": 1},
      {"type": "point", "at": [0, 0], "color": 1}
    ]
  }
}''',
)


def _parameters() -> str:
    lines = []
    for section in model.SPEC:
        fields = [f for f in section.fields
                  if f.key not in model.LOCAL_KEYS and f.kind not in ("cells", "file")
                  and not f.key.startswith("image_")]
        if not fields:
            continue
        lines.append(f"\n{section.title}:")
        for f in fields:
            if f.kind == "bool":
                kind = "true или false"
            elif f.kind == "choice":
                kind = " | ".join(f'"{v}" ({text.lower()})' for v, text in f.choices)
            elif f.kind == "color":
                kind = '"#RRGGBB"' + (' или "" (основной цвет)' if f.optional else "")
            else:
                kind = f"{'целое' if f.kind == 'int' else 'число'} от {f.lo:g} до {f.hi:g}"
                kind += f", {f.unit}" if f.unit else ""
            default = {True: "true", False: "false"}.get(f.default, f.default) \
                if isinstance(f.default, bool) else f.default
            tip = f" {f.tip}" if f.tip else ""
            lines.append(f"- {f.key}: {f.label}. {kind}. "
                         f"По умолчанию {default if default != '' else 'основной цвет'}.{tip}")
    return "\n".join(lines)


def for_code(request: str = "") -> str:
    """Инструкция для текстовой модели."""
    half = drawing.HALF
    task = request.strip() or "[ОПИШИТЕ ЗДЕСЬ НУЖНЫЙ ПРИЦЕЛ]"
    return f"""Ты создаешь прицел для программы Crosshair Overlay. Прицел статичен и выводится в центре экрана поверх игры.

ЗАДАЧА
{task}

ОТВЕТ
Верни только JSON в одном блоке кода, без пояснений. Один прицел — объект. Несколько вариантов — список объектов.
{{
  "name": "короткое название, до 60 знаков",
  "params": {{ параметры, отличные от стандартных }},
  "draw": {{ необязательный рисунок по клеткам }}
}}

ПРАВИЛА
1. Используй только параметры из списка ниже. Не придумывай новых.
2. Все размеры заданы в пикселях экрана. Обычный прицел имеет ширину 10–40 пикселей. Крупнее делай, только если об этом просят.
3. Центр экрана должен оставаться различимым: не закрывай его крупной сплошной фигурой.
4. Прицел должен читаться на светлом и темном фоне. Используй яркий цвет и outline_on: true.
5. Слой виден, только если его параметр ..._on равен true. Внутренние лучи включай явно: "rays_on": true.
6. Простые формы (крест, точка, круг, рамка, шкала) задавай через params. Рисунок draw нужен только для форм, которых в params нет.
7. Если задача не требует анимации, оставь "anim": "none".

РИСУНОК draw
- center: "pixel" — клетка (0, 0) лежит точно в центре экрана, ширина рисунка нечетная. "gap" — центр лежит между клетками -1 и 0, ширина четная. Если нет причин для иного, выбирай "pixel".
- Координаты [x, y]: x растет вправо, y растет вниз, от -{half} до {half} (для "gap" до {half - 1}). Одна клетка равна одному пикселю.
- symmetry: "none", "x" (отразить влево и вправо), "y" (вверх и вниз), "quad" (в четыре стороны), "spin" (повороты на 90°), "oct" (восемь сторон). Отражения добавляются сами: при "quad" рисуй только четверть, где x >= 0 и y >= 0.
- shapes: список фигур, которые наносятся по порядку.
  {{"type": "point", "at": [x, y], "color": 0}}
  {{"type": "line", "from": [x, y], "to": [x, y], "color": 0}}
  {{"type": "rect", "from": [x, y], "to": [x, y], "color": 0, "fill": false}}
  {{"type": "ellipse", "from": [x, y], "to": [x, y], "color": 0, "fill": false}}
  Для rect и ellipse указываются противоположные углы. "erase": true стирает клетки фигуры.
- color: 0 — основной цвет color, 1 — draw_c1, 2 — draw_c2, 3 — draw_c3.
- Вместо shapes можно дать pixels: список строк одинаковой длины, где «.» — пусто, а 0, 1, 2, 3 — номер цвета. Ширина и высота должны быть обе четными или обе нечетными.

ПАРАМЕТРЫ params
{_parameters()}

ПРИМЕР 1. Прицел из параметров
{EXAMPLES[0]}

ПРИМЕР 2. Прицел с рисунком
{EXAMPLES[1]}

ПРОВЕРЬ ПЕРЕД ОТВЕТОМ
- JSON корректен: двойные кавычки, нет комментариев и лишних запятых.
- Каждый параметр есть в списке, значение входит в диапазон.
- Включен хотя бы один видимый слой.
- Прицел симметричен относительно центра, если задача не требует иного.
"""


def for_image(request: str = "") -> str:
    """Запрос для модели, создающей картинки. На английском: его понимают все такие модели."""
    task = request.strip() or "[DESCRIBE THE CROSSHAIR HERE]"
    return f"""Create one flat 2D crosshair (aiming reticle) for a video game HUD.

Design: {task}

Requirements:
- Square image, 1:1. The crosshair is exactly in the middle and fills about 70% of the frame.
- Straight front view, perfectly symmetrical, no perspective.
- Plain solid pure black background (#000000) with nothing else on it. Do not draw a transparency checkerboard.
- 1 to 3 flat bright colors. No black or dark parts inside the crosshair.
- Thick, clean lines with sharp edges: the image will be reduced to about 32 x 32 pixels.
- Keep the center open or mark it with one small dot.
- No glow, shadow, gradient, texture, 3D effect, text, watermark, frame, weapon or scenery.
"""


def document() -> str:
    """Содержимое AI_INSTRUCTION.md."""
    return f"""# Инструкция для нейросети

Файл создан командой `python -m crosshair_overlay.prompts`. Те же тексты копируются в программе:
раздел «Генерация», кнопка «Скопировать инструкцию».

1. Скопируйте текст ниже в любую нейросеть и замените строку в квадратных скобках описанием.
2. Скопируйте ответ целиком: лишний текст вокруг кода не мешает.
3. В программе откройте «Генерация» и нажмите «Вставить».

## Для текстовой нейросети (ответ кодом)

````text
{for_code()}````

## Для нейросети, создающей картинки

````text
{for_image()}````

Картинку можно вставить из буфера обмена, перетащить в окно или открыть файлом. Фон удаляется
автоматически.
"""


if __name__ == "__main__":
    from pathlib import Path

    Path(__file__).parent.parent.joinpath("AI_INSTRUCTION.md").write_text(
        document(), encoding="utf-8", newline="\n")
