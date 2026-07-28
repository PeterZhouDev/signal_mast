const FULCRUM_HEIGHTS = { TALL: 1850, SHORT: 1430 };

const DEFAULT_COMPONENT_MASSES = {
  FRONT_BRACKET: 18.0,
  SIDE_BRACKET: 18.0,
  ASPECT_3: 24.0,
  SEARCHLIGHT: 16.0,
  C_LIGHT: 8.5,
  ROUTE_INDICATOR: 44.0,
  BANNER_INDICATOR: 18.0
};

const SIGNAL_TYPES = {
  '3_ASPECT': { label: '3-Aspect Head', offset: 450, mass: 'ASPECT_3' },
  SEARCHLIGHT: { label: 'Searchlight', offset: 450, mass: 'SEARCHLIGHT' },
  C_LIGHT: { label: 'C-Light Unit', offset: 250, mass: 'C_LIGHT' },
  ROUTE_INDICATOR: { label: 'Route Indicator', offset: 0, mass: 'ROUTE_INDICATOR' },
  BANNER_INDICATOR: { label: 'Banner Indicator', offset: 0, mass: 'BANNER_INDICATOR' }
};

const SIGNAL_TYPE_OPTIONS = Object.entries(SIGNAL_TYPES).map(([value, meta]) => ({ value, label: meta.label }));

const PRESETS = {
  WLG36: {
    mastType: 'SHORT',
    mastHeight: 3200,
    signals: [
      { id: 1, type: '3_ASPECT', headName: 'A Head', bracketType: 'FRONT', bracketHeight: 2750, offset: 450 }
    ]
  },
  WLG7: {
    mastType: 'TALL',
    mastHeight: 4800,
    signals: [
      { id: 1, type: '3_ASPECT', headName: 'A Head', bracketType: 'FRONT', bracketHeight: 3970, offset: 450 },
      { id: 2, type: '3_ASPECT', headName: 'B Head', bracketType: 'FRONT', bracketHeight: 2600, offset: 450 },
      { id: 3, type: 'C_LIGHT', headName: 'C Light', bracketType: 'FRONT', bracketHeight: 1960, offset: 250 }
    ]
  },
  WLG28: {
    mastType: 'TALL',
    mastHeight: 4800,
    signals: [
      { id: 1, type: 'ROUTE_INDICATOR', headName: 'Route Indicator', bracketType: 'FRONT', bracketHeight: 4420, offset: 0 },
      { id: 2, type: '3_ASPECT', headName: 'A Head', bracketType: 'FRONT', bracketHeight: 3970, offset: 450 },
      { id: 3, type: '3_ASPECT', headName: 'B Head', bracketType: 'FRONT', bracketHeight: 2600, offset: 450 },
      { id: 4, type: 'C_LIGHT', headName: 'C Light', bracketType: 'FRONT', bracketHeight: 1960, offset: 250 }
    ]
  },
  WLG2: {
    mastType: 'SHORT',
    mastHeight: 3200,
    signals: [
      { id: 1, type: '3_ASPECT', headName: 'A Head', bracketType: 'FRONT', bracketHeight: 2750, offset: 450 },
      { id: 2, type: 'C_LIGHT', headName: 'C Light', bracketType: 'FRONT', bracketHeight: 1730, offset: 250 }
    ]
  }
};

const MASS_KEYS = Object.keys(DEFAULT_COMPONENT_MASSES);
const TAB_CLASSES = { active: 'tab tab--active', inactive: 'tab tab--inactive' };
