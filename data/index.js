
"use strict";

window.SLAYER_DATA = (() => {
  const parts = window.SLAYER_DATA_PARTS || {};
  const MASTER_DATA = parts.MASTER_DATA || [];
  const TASK_DATA = parts.TASK_DATA || [];
  const SUPPLEMENTAL_TASK_DATA = parts.SUPPLEMENTAL_TASK_DATA || [];
  const BOSS_TASK_DATA = parts.BOSS_TASK_DATA || [];
  const REGULAR_TASK_DATA = [...TASK_DATA, ...SUPPLEMENTAL_TASK_DATA];
  const CATALOG_DATA = [...REGULAR_TASK_DATA, ...BOSS_TASK_DATA];
  const LOCATION_DATA = parts.LOCATION_DATA || [];
  const IMAGE_OVERRIDES = parts.IMAGE_OVERRIDES || {};

  return {
    MASTER_DATA,
    TASK_DATA,
    SUPPLEMENTAL_TASK_DATA,
    BOSS_TASK_DATA,
    REGULAR_TASK_DATA,
    CATALOG_DATA,
    LOCATION_DATA,
    IMAGE_OVERRIDES
  };
})();
