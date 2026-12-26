import type { Rectangle } from "electron";

// Where the table screen's window goes (window.ts openTableScreen). Pure, so
// tests/table-window.test.mjs can hold it to every arrangement of displays.

export interface TableDisplay {
  id: number;
  bounds: Rectangle;
  workArea: Rectangle;
}

export interface TablePlace {
  bounds: Rectangle;
  fullscreen: boolean;
}

// A second display is the TV, and the view fills it. On the only display it
// is an ordinary window, smaller than the desktop and to the lower right, so
// it can be dragged, resized or cast and the table stays in sight behind it.
// Sized to the whole screen there, it hid the table and its title bar with
// it, and looked as if it had taken the table's place.
const SHARE = 0.7;

export function tablePlace(displays: readonly TableDisplay[], here: TableDisplay): TablePlace {
  const other = displays.find((display) => display.id !== here.id);
  if (other) {
    return { bounds: { ...other.bounds }, fullscreen: true };
  }
  const area = here.workArea;
  const width = Math.round(area.width * SHARE);
  const height = Math.round(area.height * SHARE);
  return {
    bounds: { x: area.x + area.width - width, y: area.y + area.height - height, width, height },
    fullscreen: false,
  };
}
