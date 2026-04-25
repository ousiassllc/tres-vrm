import { GlobalRegistrator } from '@happy-dom/global-registrator';

// happy-dom を register すると fetch が CORS 制約を受ける。HTTP smoke を回す
// テストでは TRES_VRM_TEST_NO_HAPPY_DOM=1 で skip できるようにする。
if (typeof globalThis.document === 'undefined' && !process.env.TRES_VRM_TEST_NO_HAPPY_DOM) {
  GlobalRegistrator.register();
}
