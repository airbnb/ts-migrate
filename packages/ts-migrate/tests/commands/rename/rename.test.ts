import fs from 'fs';
import path from 'path';
import rename from '../../../commands/rename';
import { createDir, copyDir, deleteDir, getDirData } from '../../test-utils';

jest.mock('updatable-log', () => {
  // eslint-disable-next-line global-require
  const { mockUpdatableLog } = require('../../test-utils');
  return mockUpdatableLog();
});

describe('rename command', () => {
  let rootDir: string;
  beforeEach(() => {
    rootDir = createDir();
  });

  afterEach(() => {
    deleteDir(rootDir);
  });

  it('Renames JS/JSX files to TS/TSX', () => {
    const inputDir = path.resolve(__dirname, 'input');
    const outputDir = path.resolve(__dirname, 'output');
    copyDir(inputDir, rootDir);

    const renamedFiles = rename({ rootDir });
    const renamedFilesRelativeToRootDir = renamedFiles
      ?.map(({ oldFile, newFile }) => {
        const filePathRelativeToRootDir = (filePath: string) => path.relative(rootDir, filePath);
        return {
          oldFile: filePathRelativeToRootDir(oldFile),
          newFile: filePathRelativeToRootDir(newFile),
        };
      })
      .sort((a, b) => {
        const getSortKey = ({ oldFile, newFile }: typeof a) => oldFile + newFile;
        const sortKeyA = getSortKey(a);
        const sortKeyB = getSortKey(b);

        if (sortKeyA === sortKeyB) {
          return 0;
        }

        return sortKeyA < sortKeyB ? -1 : 1;
      });

    const [rootData, outputData] = getDirData(rootDir, outputDir);
    expect(rootData).toEqual(outputData);
    expect(renamedFilesRelativeToRootDir).toEqual([
      { oldFile: path.join('dir-a', 'file-2.js'), newFile: path.join('dir-a', 'file-2.ts') },
      { oldFile: path.join('dir-a', 'file-3.jsx'), newFile: path.join('dir-a', 'file-3.tsx') },
      { oldFile: path.join('dir-a', 'file-4.js'), newFile: path.join('dir-a', 'file-4.tsx') },
      { oldFile: path.join('dir-a', 'file-5.js'), newFile: path.join('dir-a', 'file-5.tsx') },
      { oldFile: path.join('dir-a', 'file-6.js'), newFile: path.join('dir-a', 'file-6.tsx') },
      { oldFile: 'file-1.js', newFile: 'file-1.ts' },
    ]);
  });

  it('does not overwrite existing TypeScript files or partially rename sources', () => {
    fs.writeFileSync(path.join(rootDir, 'tsconfig.json'), JSON.stringify({ include: ['**/*.js'] }));
    const firstSource = path.join(rootDir, 'first.js');
    const secondSource = path.join(rootDir, 'second.js');
    const existingTarget = path.join(rootDir, 'second.ts');
    fs.writeFileSync(firstSource, 'export const first = true;');
    fs.writeFileSync(secondSource, 'export const second = true;');
    fs.writeFileSync(existingTarget, 'export const existing = true;');

    expect(rename({ rootDir })).toBeNull();
    expect(fs.readFileSync(firstSource, 'utf8')).toBe('export const first = true;');
    expect(fs.readFileSync(secondSource, 'utf8')).toBe('export const second = true;');
    expect(fs.readFileSync(existingTarget, 'utf8')).toBe('export const existing = true;');
    expect(fs.existsSync(path.join(rootDir, 'first.ts'))).toBe(false);
  });

  it('does not rename multiple sources to the same TypeScript target', () => {
    fs.writeFileSync(
      path.join(rootDir, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: { jsx: 'react' },
        files: ['Button.js', 'Button.jsx'],
      }),
    );
    const javascriptSource = path.join(rootDir, 'Button.js');
    const jsxSource = path.join(rootDir, 'Button.jsx');
    fs.writeFileSync(javascriptSource, "import React from 'react'; export default () => <div />;");
    fs.writeFileSync(jsxSource, 'export default () => <span />;');

    expect(rename({ rootDir })).toBeNull();
    expect(fs.existsSync(javascriptSource)).toBe(true);
    expect(fs.existsSync(jsxSource)).toBe(true);
    expect(fs.existsSync(path.join(rootDir, 'Button.tsx'))).toBe(false);
  });
});
