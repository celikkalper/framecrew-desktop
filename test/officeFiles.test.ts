import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { officeFiles } from '../src/main/officeFiles';

let office = '';
beforeEach(() => { office = mkdtempSync(path.join(tmpdir(), 'office-files-')); });
afterEach(() => rmSync(office, { recursive: true, force: true }));

const video = (place: string, at: number, file = 'video.mp4') => {
  const output = path.join(office, 'workspace/channels', place, 'output');
  mkdirSync(output, { recursive: true });
  writeFileSync(path.join(output, file), '');
  utimesSync(path.join(output, file), at, at);
};

it('lists channels and the videos finished last, Shorts too', async () => {
  video('deniz/videos/fener', 100);
  video('deniz/videos/fener/shorts/fener-short-1', 300);
  video('orman/videos/shorts/tilki', 200);
  video('orman/videos/taslak', 400, 'video-draft.mp4');
  const { channels, videos } = await officeFiles(office);
  expect(channels.map(({ name }) => name)).toEqual(['deniz', 'orman']);
  expect(videos.map(({ name }) => name)).toEqual(['fener-short-1', 'tilki', 'fener']);
  expect((await officeFiles(office, 1)).videos).toHaveLength(1);
});

it('finds a video that carries its title', async () => {
  video('deniz/videos/fener', 100, 'Fener Neden Söndü.mp4');
  writeFileSync(path.join(office, 'workspace/channels/deniz/videos/fener/output/final-video.json'), '{"file":"Fener Neden Söndü.mp4"}');
  expect((await officeFiles(office)).videos.map(({ name }) => name)).toEqual(['fener']);
});

it('is empty for a new office', async () => { expect(await officeFiles(office)).toEqual({ channels: [], videos: [] }); });
