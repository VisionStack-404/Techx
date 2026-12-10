import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCenterCropRect,
  getPresetBannerById,
  PRESET_TECH_BANNERS,
  validateImageFile,
} from './mediaUpload';

test('computeCenterCropRect computes centered square and 3:1 aspect crops accurately', () => {
  // Wide 1600x800 photo cropped to 400x400 avatar -> center 800x800 square at sx=400
  const avatarCrop = computeCenterCropRect(1600, 800, 400, 400);
  assert.deepEqual(avatarCrop, { sx: 400, sy: 0, sw: 800, sh: 800 });

  // Square 1200x1200 photo cropped to 1200x400 banner (3:1) -> center 1200x400 slice at sy=400
  const bannerCrop = computeCenterCropRect(1200, 1200, 1200, 400);
  assert.deepEqual(bannerCrop, { sx: 0, sy: 400, sw: 1200, sh: 400 });
});

test('getPresetBannerById falls back to default preset when unknown', () => {
  assert.equal(getPresetBannerById('circuit-grid').id, 'circuit-grid');
  assert.equal(getPresetBannerById('non-existent').id, PRESET_TECH_BANNERS[0].id);
});

test('validateImageFile rejects non-image types and oversized files', () => {
  const badType = { type: 'application/pdf', size: 1024 } as File;
  assert.ok(validateImageFile(badType)?.includes('valid image'));

  const tooBig = { type: 'image/png', size: 12 * 1024 * 1024 } as File;
  assert.ok(validateImageFile(tooBig)?.includes('10 MB'));

  const goodImg = { type: 'image/png', size: 512 * 1024 } as File;
  assert.equal(validateImageFile(goodImg), null);
});
