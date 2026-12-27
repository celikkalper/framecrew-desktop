import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';

/** What the Files menu offers: the channel folders and the folders of the videos finished last. */
export interface OfficeFiles { channels: { name: string; folder: string }[]; videos: { name: string; folder: string }[] }

const foldersIn = async (folder: string) => (await readdir(folder, { withFileTypes: true }).catch(() => [])).filter((entry) => entry.isDirectory() && !entry.name.startsWith('.')).map(({ name }) => path.join(folder, name));
/** Folders of videos made for one place, not of a video. */
const kinds = ['shorts', 'instagram', 'tiktok'];

async function videosIn(channel: string): Promise<string[]> {
  const inside = await foldersIn(path.join(channel, 'videos'));
  const long = inside.filter((folder) => !kinds.includes(path.basename(folder)));
  const others = [...inside.filter((folder) => kinds.includes(path.basename(folder))), ...long.map((folder) => path.join(folder, 'shorts'))];
  return [...long, ...(await Promise.all(others.map(foldersIn))).flat()];
}

export async function officeFiles(office: string, most = 6): Promise<OfficeFiles> {
  const channels = await foldersIn(path.join(office, 'workspace', 'channels'));
  const found = await Promise.all((await Promise.all(channels.map(videosIn))).flat().map(async (folder) => ({
    folder, finished: await stat(path.join(folder, 'output', 'video.mp4')).then(({ mtimeMs }) => mtimeMs, () => 0),
  })));
  const videos = found.filter(({ finished }) => finished > 0).sort((a, b) => b.finished - a.finished).slice(0, most);
  const named = (folder: string) => ({ name: path.basename(folder), folder });
  return { channels: channels.map(named), videos: videos.map(({ folder }) => named(folder)) };
}
