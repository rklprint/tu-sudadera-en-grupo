import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_CATALOG } from "../lib/catalog";
import { currentProductPhotos, getGarmentProfile, photoIdentity, previewDesign } from "../lib/garment-profile";
import { HOODIE_MOCKUPS, hoodieMockupPath } from "../lib/hoodie-mockups";
import { GILDAN_18500_SIZE_GUIDE, GILDAN_2000_SIZE_GUIDE } from "../lib/size-guides";
import { sleevePlacement } from "../lib/sleeve-preview";
import { storefrontColorName, storefrontPhoto, storefrontSwatch } from "../lib/storefront-photo";

const [hoodie, shirt] = DEFAULT_CATALOG;

test("known public pairs move together to v2 without mutating historical assets", () => {
  for (const product of DEFAULT_CATALOG) for (const color of product.colors) {
    const pair = HOODIE_MOCKUPS.find(p => p.slug === color.slug)!;
    const frontImage = product === hoodie ? hoodieMockupPath(pair.file, "front") : `/products/camiseta/${pair.slug}/front.webp`;
    const backImage = product === hoodie ? hoodieMockupPath(pair.file, "back") : `/products/camiseta/${pair.slug}/back.webp`;
    const original = Object.freeze({ ...color, frontImage, backImage });
    assert.deepEqual(currentProductPhotos(product, original, color), color);
    assert.deepEqual(currentProductPhotos(product, { ...color,
      frontImage: storefrontPhoto(frontImage, "front"), backImage: storefrontPhoto(backImage, "back") }, color), color);
    if (product === hoodie) {
      assert.deepEqual(currentProductPhotos(product, { ...color,
        frontImage: `/products/gildan-18500/color-${pair.legacyFront}/front.webp`,
        backImage: `/products/gildan-18500/color-${pair.legacyBack}/back.webp`,
      }, color), color);
    }
    assert.equal(getGarmentProfile(product, original, "front"), undefined);
    assert.equal(getGarmentProfile(product, original, "back"), undefined);
    assert.equal(storefrontPhoto(frontImage, "front", 2000), frontImage);
  }
});

test("unknown, incomplete and mismatched managed pairs keep their exact sources", () => {
  const granate = hoodie.colors[0];
  const known = { ...granate, frontImage: hoodieMockupPath("granate", "front"), backImage: hoodieMockupPath("granate", "back") };
  for (const patch of [
    { name: "Otra variante" }, { value: "#aa0000" }, { slug: "negro" }, { assetKey: "propia" },
    { frontImage: "" }, { backImage: undefined }, { frontImage: "/products/especial/front.png" },
    { backImage: hoodieMockupPath("rosa", "back") }, { backImage: granate.frontImage },
    { frontImage: shirt.colors[0].frontImage },
  ]) {
    const managed = { ...known, ...patch };
    assert.equal(currentProductPhotos(hoodie, managed, granate), managed);
  }
  assert.equal(currentProductPhotos({ ...hoodie, model: "Otro" }, known, granate), known);
  assert.equal(currentProductPhotos(hoodie, known, undefined), known);
  for (const src of ["/products/especial/front.png", "/products/v2/18500/otro/front-2000.webp",
    "/products/v2/18500/granate/front-2000.webp?a", granate.backImage]) {
    assert.equal(photoIdentity(src, "front"), undefined);
    assert.equal(storefrontPhoto(src, "front", 320), src);
  }
  assert.equal(storefrontSwatch({ ...known, frontImage: "/products/propia.webp" }), known.value);
});

test("both physical sleeves and all approved designs stay registered across the 36 views", () => {
  for (const product of DEFAULT_CATALOG) {
    const guide = product === hoodie ? GILDAN_18500_SIZE_GUIDE : GILDAN_2000_SIZE_GUIDE;
    const torsoWidth = product === hoodie ? 49 : 47;
    const approxCmPerPoint = guide.measurements[0].widthCm / torsoWidth;
    const template = getGarmentProfile(product, product.colors[0], "front");
    assert.ok(template);
    assert.ok(template.chest.coordinatesWidth * approxCmPerPoint <= 21);
    assert.ok(template.chest.logoWidth * approxCmPerPoint <= 14.8);
    assert.ok(template.back.size.width * approxCmPerPoint <= 29.7);
    assert.ok(template.back.size.height * approxCmPerPoint <= 42);
    assert.equal(template.back.position.x + template.back.size.width / 2, 50);
    if (product === hoodie) {
      assert.ok(template.chest.y - template.chest.logoWidth / 2 > 32.3);
      assert.ok(template.chest.y + template.chest.logoWidth / 2 < 64.5);
      assert.ok(template.back.position.y > 29);
    }
    for (const color of product.colors) {
      const front = sleevePlacement(product.slug, color.frontImage, "front")!;
      const back = sleevePlacement(product.slug, color.backImage, "back")!;
      assert.equal(front.x + back.x, 100);
      assert.equal(front.rotation, -back.rotation);
      assert.equal(front.y, back.y);
      assert.equal(front.width, back.width);
      assert.equal(sleevePlacement(product.slug, color.backImage, "front"), undefined);
      assert.match(storefrontSwatch(color), /^#[a-f0-9]{6}$/i);
      for (const side of ["front", "back"] as const) {
        const profile = getGarmentProfile(product, color, side);
        assert.equal(profile, template);
        for (const design of product.designs) {
          const preview = previewDesign(design, profile);
          assert.deepEqual(preview?.position, template.back.position);
          assert.deepEqual(preview?.size, template.back.size);
          assert.equal(previewDesign(design, undefined), design);
          const edited = { ...design, position: { x: 27, y: 30 } };
          assert.equal(previewDesign(edited, profile), edited);
          const custom = { ...design, file: "/designs/otro.webp" };
          assert.equal(previewDesign(custom, profile), custom);
        }
      }
    }
  }
});

test("display names and sampled colours never replace stored identifiers", () => {
  const grey = hoodie.colors.find(c => c.slug === "gris")!;
  assert.equal(grey.name, "Gris");
  assert.equal(storefrontColorName(grey), "Gris oscuro");
  assert.equal(grey.value, "#585759");
  assert.notEqual(storefrontSwatch(hoodie.colors[0]), storefrontSwatch(shirt.colors[0]));
});
