import { defineConfig } from 'oxlint';
import legibility from 'oxlint-plugin-legibility';

export default defineConfig(legibility.configs.agentStrict);
