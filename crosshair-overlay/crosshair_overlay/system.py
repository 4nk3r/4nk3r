"""Обращения к Windows API.

Используются только функции оконной подсистемы. Процесс игры не открывается,
его память не читается, код в него не внедряется, ввод не имитируется.
На других системах функции возвращают нейтральные значения.
"""

from __future__ import annotations

import ctypes
import os
import sys

from PySide6.QtCore import QAbstractNativeEventFilter, Qt
from PySide6.QtGui import QKeySequence

WINDOWS = sys.platform == "win32"

MOD_ALT, MOD_CONTROL, MOD_SHIFT, MOD_NOREPEAT = 1, 2, 4, 0x4000
WM_HOTKEY = 0x0312

_K = Qt.Key
_VK = {
    _K.Key_Insert: 0x2D, _K.Key_Delete: 0x2E, _K.Key_Home: 0x24, _K.Key_End: 0x23,
    _K.Key_PageUp: 0x21, _K.Key_PageDown: 0x22, _K.Key_Left: 0x25, _K.Key_Up: 0x26,
    _K.Key_Right: 0x27, _K.Key_Down: 0x28, _K.Key_Pause: 0x13, _K.Key_ScrollLock: 0x91,
    _K.Key_Space: 0x20,
}


def parse_hotkey(text: str) -> tuple[int, int] | None:
    """Модификаторы и виртуальный код клавиши; None, если сочетание непригодно."""
    seq = QKeySequence(text)
    if seq.count() != 1:
        return None
    combo = seq[0]
    key, held = combo.key(), combo.keyboardModifiers()
    mods = 0
    for flag, bit in ((Qt.KeyboardModifier.AltModifier, MOD_ALT),
                      (Qt.KeyboardModifier.ControlModifier, MOD_CONTROL),
                      (Qt.KeyboardModifier.ShiftModifier, MOD_SHIFT)):
        if held & flag:
            mods |= bit
    code = key.value
    if _K.Key_F1.value <= code <= _K.Key_F24.value:
        return mods, 0x70 + code - _K.Key_F1.value
    if 0x30 <= code <= 0x39 or 0x41 <= code <= 0x5A:
        vk = code
    elif key in _VK:
        vk = _VK[key]
    else:
        return None
    # Без Ctrl или Alt обычная клавиша перестала бы работать во всех программах.
    return (mods, vk) if mods & (MOD_ALT | MOD_CONTROL) else None


if WINDOWS:
    from ctypes import wintypes as w

    _user32 = ctypes.WinDLL("user32", use_last_error=True)

    class _MonitorInfo(ctypes.Structure):
        _fields_ = [("size", w.DWORD), ("monitor", w.RECT), ("work", w.RECT),
                    ("flags", w.DWORD)]

    def _declare(name, result, *args):
        f = getattr(_user32, name)
        f.restype, f.argtypes = result, args
        return f

    _RegisterHotKey = _declare("RegisterHotKey", w.BOOL, w.HWND, ctypes.c_int, w.UINT, w.UINT)
    _UnregisterHotKey = _declare("UnregisterHotKey", w.BOOL, w.HWND, ctypes.c_int)
    _GetAsyncKeyState = _declare("GetAsyncKeyState", ctypes.c_short, ctypes.c_int)
    _GetSystemMetrics = _declare("GetSystemMetrics", ctypes.c_int, ctypes.c_int)
    _GetForegroundWindow = _declare("GetForegroundWindow", w.HWND)
    _GetWindowTextW = _declare("GetWindowTextW", ctypes.c_int, w.HWND, w.LPWSTR, ctypes.c_int)
    _GetWindowThreadProcessId = _declare("GetWindowThreadProcessId", w.DWORD, w.HWND,
                                         ctypes.POINTER(w.DWORD))
    _MonitorFromPoint = _declare("MonitorFromPoint", w.HMONITOR, w.POINT, w.DWORD)
    _GetMonitorInfoW = _declare("GetMonitorInfoW", w.BOOL, w.HMONITOR,
                                ctypes.POINTER(_MonitorInfo))
    _SetWindowPos = _declare("SetWindowPos", w.BOOL, w.HWND, w.HWND, ctypes.c_int,
                             ctypes.c_int, ctypes.c_int, ctypes.c_int, w.UINT)
    _GetWindowLongPtrW = _declare("GetWindowLongPtrW", ctypes.c_ssize_t, w.HWND, ctypes.c_int)
    _SetWindowLongPtrW = _declare("SetWindowLongPtrW", ctypes.c_ssize_t, w.HWND, ctypes.c_int,
                                  ctypes.c_ssize_t)


def never_activate(widget) -> None:
    """Запретить системе делать окно активным. Qt этот стиль не устанавливает."""
    if WINDOWS:
        ex_style, no_activate = -20, 0x08000000
        hwnd = int(widget.winId())
        style = _GetWindowLongPtrW(hwnd, ex_style)
        if not style & no_activate:
            _SetWindowLongPtrW(hwnd, ex_style, style | no_activate)


def mouse_buttons() -> tuple[bool, bool]:
    """Нажаты ли основная и дополнительная кнопки мыши."""
    if not WINDOWS:
        return False, False
    left = _GetAsyncKeyState(0x01) < 0
    right = _GetAsyncKeyState(0x02) < 0
    # Функция сообщает физические кнопки и не учитывает их перестановку в системе.
    return (right, left) if _GetSystemMetrics(23) else (left, right)


def foreground_title() -> str | None:
    """Заголовок активного окна; None для окон этого приложения и вне Windows."""
    if not WINDOWS:
        return None
    hwnd = _GetForegroundWindow()
    if not hwnd:
        return ""
    pid = w.DWORD()
    _GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
    if pid.value == os.getpid():
        return None
    buffer = ctypes.create_unicode_buffer(512)
    _GetWindowTextW(hwnd, buffer, 512)
    return buffer.value


def screen_rect(screen) -> tuple[int, int, int, int]:
    """Положение и размер монитора в физических пикселях."""
    g, ratio = screen.geometry(), screen.devicePixelRatio()
    if WINDOWS:
        # Начало координат экрана Qt хранит в физических пикселях, размер — в логических.
        info = _MonitorInfo(size=ctypes.sizeof(_MonitorInfo))
        handle = _MonitorFromPoint(w.POINT(g.x(), g.y()), 2)
        if handle and _GetMonitorInfoW(handle, ctypes.byref(info)):
            r = info.monitor
            return r.left, r.top, r.right - r.left, r.bottom - r.top
    return g.x(), g.y(), round(g.width() * ratio), round(g.height() * ratio)


def place_on_top(widget, x: int, y: int, side: int) -> None:
    """Поставить квадратное окно поверх остальных, не забирая фокус у игры."""
    if WINDOWS:
        topmost, no_activate, no_owner_z = -1, 0x0010, 0x0200
        _SetWindowPos(int(widget.winId()), topmost, x, y, side, side, no_activate | no_owner_z)
    else:
        ratio = widget.devicePixelRatioF()
        widget.setGeometry(x, y, round(side / ratio), round(side / ratio))
        widget.raise_()


class Hotkeys(QAbstractNativeEventFilter):
    """Глобальные сочетания клавиш."""

    def __init__(self, callback):
        super().__init__()
        self._callback = callback
        self._actions: dict[int, str] = {}

    def register(self, bindings: dict[str, str]) -> list[str]:
        """Заменить все сочетания. Возвращает действия, которые назначить не удалось."""
        self.clear()
        failed = []
        for number, (action, text) in enumerate(bindings.items(), 1):
            if not text:
                continue
            parsed = parse_hotkey(text)
            if parsed is None:
                failed.append(action)
            elif WINDOWS:
                if _RegisterHotKey(None, number, parsed[0] | MOD_NOREPEAT, parsed[1]):
                    self._actions[number] = action
                else:
                    failed.append(action)
        return failed

    def clear(self) -> None:
        for number in self._actions:
            _UnregisterHotKey(None, number)
        self._actions.clear()

    def nativeEventFilter(self, event_type, message):
        if WINDOWS and self._actions:
            msg = w.MSG.from_address(int(message))
            if msg.message == WM_HOTKEY and msg.wParam in self._actions:
                self._callback(self._actions[msg.wParam])
                return True, 0
        return False, 0
