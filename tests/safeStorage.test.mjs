import test from "node:test";
import assert from "node:assert/strict";

import {
  safeGetLocalStorageItem,
  safeSetLocalStorageItem,
  safeRemoveLocalStorageItem,
} from "../src/utils/safeStorage.js";

function withLocalStorage(storage, run) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    writable: true,
    value: storage,
  });

  try {
    run();
  } finally {
    if (descriptor) {
      Object.defineProperty(globalThis, "localStorage", descriptor);
    } else {
      delete globalThis.localStorage;
    }
  }
}

test("safe storage helpers read, write and remove values", () => {
  const values = new Map([["saved", "value"]]);
  withLocalStorage(
    {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, String(value)),
      removeItem: (key) => values.delete(key),
    },
    () => {
      assert.equal(safeGetLocalStorageItem("saved"), "value");
      assert.equal(safeSetLocalStorageItem("saved", "updated"), true);
      assert.equal(safeGetLocalStorageItem("saved"), "updated");
      assert.equal(safeRemoveLocalStorageItem("saved"), true);
      assert.equal(safeGetLocalStorageItem("saved"), null);
    },
  );
});

test("safe storage helpers fail closed when browser storage is blocked", () => {
  const originalWarn = console.warn;
  console.warn = () => {};

  try {
    withLocalStorage(undefined, () => {
      assert.equal(safeGetLocalStorageItem("saved"), null);
      assert.equal(safeSetLocalStorageItem("saved", "value"), false);
      assert.equal(safeRemoveLocalStorageItem("saved"), false);
    });
  } finally {
    console.warn = originalWarn;
  }
});

test("safe storage helpers catch storage operation failures", () => {
  const originalWarn = console.warn;
  console.warn = () => {};

  try {
    withLocalStorage(
      {
        getItem() {
          throw new Error("Storage read denied");
        },
        setItem() {
          throw new Error("Storage quota exceeded");
        },
        removeItem() {
          throw new Error("Storage removal denied");
        },
      },
      () => {
        assert.equal(safeGetLocalStorageItem("saved"), null);
        assert.equal(safeSetLocalStorageItem("saved", "value"), false);
        assert.equal(safeRemoveLocalStorageItem("saved"), false);
      },
    );
  } finally {
    console.warn = originalWarn;
  }
});

test("safe storage helpers catch a throwing localStorage getter", () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const originalWarn = console.warn;
  console.warn = () => {};
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    get() {
      throw new Error("Storage access denied");
    },
  });

  try {
    assert.equal(safeGetLocalStorageItem("saved"), null);
    assert.equal(safeSetLocalStorageItem("saved", "value"), false);
    assert.equal(safeRemoveLocalStorageItem("saved"), false);
  } finally {
    console.warn = originalWarn;
    if (descriptor) {
      Object.defineProperty(globalThis, "localStorage", descriptor);
    } else {
      delete globalThis.localStorage;
    }
  }
});
