/**
 * Забросить фото в папки 01..02..
 * Запуск
 * node generate-thumbs.js
 */
import fs from "fs";
import path from "path";
import sharp from "sharp";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rootFolder = path.join(__dirname, "public/gallery");
const allowedExt = [".jpg", ".png", ".webp"];
const defaultThumbSizes = [200, 367, 600];

// Можно задать размеры через аргумент: node generate-thumbs.js 150,300
// eslint-disable-next-line no-undef
const thumbSizes = process.argv[2] ? process.argv[2].split(",").map(s => parseInt(s)) : defaultThumbSizes;

console.log(`Миниатюры будут созданы размером: ${thumbSizes.join(", ")} px`);

async function createThumbnail(inputPath, outputPath, maxSize) {
  try {
    const metadata = await sharp(inputPath).metadata();
    const { width, height } = metadata;
    if (!width || !height) throw new Error("Не удалось получить размеры изображения");

    let resizeOptions = {};
    if (width >= height) resizeOptions.width = maxSize;
    else resizeOptions.height = maxSize;

    await sharp(inputPath).resize(resizeOptions).toFile(outputPath);
    console.log(`Миниатюра создана: ${outputPath}`);
  } catch (err) {
    console.error("Ошибка миниатюры:", err);
  }
}

function processFolder(folderName, thumbSizes) {
  const folderPath = path.join(rootFolder, folderName);

  let files = fs.readdirSync(folderPath)
    .map(file => {
      const fullPath = path.join(folderPath, file);
      const ext = path.extname(file).toLowerCase();
      if (fs.statSync(fullPath).isFile() && allowedExt.includes(ext)) {
        return { file, path: fullPath, birthtime: fs.statSync(fullPath).birthtimeMs, ext };
      }
      return null;
    })
    .filter(Boolean)
    .sort((a, b) => a.birthtime - b.birthtime);

  // Переименовываем оригиналы
  files.forEach((f, index) => {
    const newName = index + f.ext;
    const newPath = path.join(folderPath, newName);
    if (f.path !== newPath) {
      fs.renameSync(f.path, newPath);
      f.path = newPath;
      f.file = newName;
    }
  });

  // index.json без расширений
  const names = files.map((f, index) => index.toString());
  fs.writeFileSync(path.join(folderPath, "index.json"), JSON.stringify(names, null, 2));
  console.log(`index.json обновлён в ${folderPath}`);

  // Генерация миниатюр и подготовка src-base для Vue
  const srcBaseEntries = files.map((f, index) => {
    const thumbs = {};
    thumbSizes.forEach(size => {
      const thumbFolder = path.join(folderPath, `thumb/${size}`);
      if (!fs.existsSync(thumbFolder)) fs.mkdirSync(thumbFolder, { recursive: true });

      const outputPath = path.join(thumbFolder, f.file);
      const inputStat = fs.statSync(f.path);
      let needResize = true;
      if (fs.existsSync(outputPath)) {
        const thumbStat = fs.statSync(outputPath);
        if (thumbStat.mtimeMs >= inputStat.mtimeMs) needResize = false;
      }
      if (needResize) createThumbnail(f.path, outputPath, size);

      // Сохраняем путь для Vue
      thumbs[size] = `/gallery/${folderName}/thumb/${size}/${f.file}`;
    });

    return {
      id: index.toString(),
      thumbs,
      full: `/gallery/${folderName}/${f.file}`
    };
  });

  return { folderName, items: srcBaseEntries };
}

function scanRoot(thumbSizes) {
  const folders = fs.readdirSync(rootFolder).filter(name => {
    const folderPath = path.join(rootFolder, name);
    return fs.statSync(folderPath).isDirectory() && /^\d+$/.test(name);
  });

  const srcBase = {};
  folders.forEach(folder => {
    const data = processFolder(folder, thumbSizes);
    srcBase[data.folderName] = data.items;
  });

  // Записываем общий src-base.json
  const outPath = path.join(rootFolder, "src-base.json");
  fs.writeFileSync(outPath, JSON.stringify(srcBase, null, 2));
  console.log(`src-base.json обновлён: ${outPath}`);
}

// --- Стартовая обработка ---
scanRoot(thumbSizes);

// --- Watch ---
fs.watch(rootFolder, { recursive: true }, (eventType, filename) => {
  if (!filename) return;
  if (filename.includes("thumb") || filename === "src-base.json") return;

  const folderPath = path.join(rootFolder, path.dirname(filename));
  if (fs.existsSync(folderPath) && fs.statSync(folderPath).isDirectory()) {
    const folderName = path.basename(folderPath);
    if (/^\d+$/.test(folderName)) {
      console.log(`Изменения обнаружены: ${filename} в ${folderPath}`);
      scanRoot(thumbSizes);
    }
  }
});
