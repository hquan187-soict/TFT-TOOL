import assert from 'node:assert/strict';
import { findFloatingToolsDock, fitFloatingTools } from '../src/components/layout/floating-tools-bounds';

const desktop = { width: 1440, height: 900 };
const oversized = fitFloatingTools({ x: 1400, y: -20, width: 1200, height: 1200 }, desktop);
assert.deepEqual(oversized, { x: 672, y: 8, width: 760, height: 720 });

const undersized = fitFloatingTools({ x: 30, y: 50, width: 10, height: 10 }, desktop);
assert.deepEqual(undersized, { x: 30, y: 50, width: 320, height: 300 });

const phone = fitFloatingTools(oversized, { width: 300, height: 270 });
assert.deepEqual(phone, { x: 8, y: 8, width: 284, height: 254 });

const floating = { x: 400, y: 80, width: 480, height: 440 };
assert.equal(findFloatingToolsDock(floating, -380, 1440), 'left');
assert.equal(findFloatingToolsDock(floating, 545, 1440), 'right');
assert.equal(findFloatingToolsDock(floating, 0, 1440), null);
assert.equal(findFloatingToolsDock({ ...floating, x: 8 }, 10, 1440), null);
assert.equal(findFloatingToolsDock(floating, -380, 1023), null);
assert.equal(findFloatingToolsDock(floating, -380, 1024), 'left');

console.log('Floating tools fit the viewport and dock only on desktop edge drags.');
