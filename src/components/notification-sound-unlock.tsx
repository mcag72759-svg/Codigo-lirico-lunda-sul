"use client";

export function NotificationSoundUnlock() {
  function enableAndTest() {
    window.dispatchEvent(new Event("clls-notification-sound-unlock"));
    window.dispatchEvent(new Event("clls-notification-sound-test"));
  }

  return (
    <button type="button" className="btn small" onClick={enableAndTest}>
      Ativar e testar som
    </button>
  );
}
