#!/usr/bin/env node

// Compares what nginx does with a path (each `location` in its config) with what
// is told about it in the OpenAPI description, so that neither is forgotten.

import { readFile } from 'node:fs/promises';

const config = await readFile('nginx_template.conf', 'utf8');
const { paths } = JSON.parse(await readFile('openapi_template.json', 'utf8'));

// `location = /health` is only that path, `location /api/` all that begin with it
const locations = config
  .matchAll(/^\s*location (?<exact>= )?(?<path>\/\S*) \{/gm)
  .map(({ groups: { exact, path } = {} }) =>
    exact ? path : [path, '{path}'].join(''),
  )
  .toArray();

// these are files, nginx has nothing of its own for them
const described = Object.entries(paths)
  .filter(([, { get }]) => !get.tags.includes('app'))
  .map(([path]) => path)
  .filter((path) => path !== '/openapi.json');

const problems = [
  ...locations
    .filter((path) => !Object.hasOwn(paths, String(path)))
    .map((path) => `${path}: not described`),
  ...described
    .filter((path) => !locations.includes(path))
    .map((path) => `${path}: described, but not in the config of nginx`),
];

// eslint-disable-next-line no-console
for (const problem of problems) console.error(problem);

if (problems.length > 0) process.exitCode = 1;
