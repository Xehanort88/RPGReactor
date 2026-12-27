'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const native = require('pixi.js');

// WebGPU's copyExternalImageToTexture throws on a canvas that never had a
// context. The error comes out of PIXI's ticker, which then asks for no further
// frame: one empty texture on screen and the game stands still.
for (const folder of ['runtime', path.join('template', 'Demo', 'js')]) {
    test(`an empty BaseTexture is backed by a canvas with a context (${folder})`, () => {
        const made = [];
        const canvas = () => {
            const element = {
                width: 300, height: 150, contexts: [],
                getContext(type) { element.contexts.push(type); return {}; }
            };
            made.push(element);
            return element;
        };
        const PIXI = { ...native };
        const compat = fs.readFileSync(
            path.resolve(__dirname, '..', '..', folder, 'libs', 'pixi_compat.js'), 'utf8');
        vm.runInNewContext(compat, {
            PIXI,
            document: { createElement: canvas },
            console: { log() {}, warn() {}, error() {} },
            window: { location: { search: '' } }
        });

        made.length = 0;
        const base = new PIXI.BaseTexture();

        assert.equal(made.length, 1);
        assert.equal(base.source.resource, made[0]);
        assert.deepEqual([made[0].width, made[0].height], [1, 1]);
        assert.deepEqual(made[0].contexts, ['2d']);
        assert.equal(base.valid, true);
    });
}
