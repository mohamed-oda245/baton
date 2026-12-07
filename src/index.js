import resolverPackage from '@forge/resolver';

// @forge/resolver is CommonJS; pick the class whichever way the interop lands.
const Resolver = resolverPackage.default || resolverPackage.Resolver;
import * as service from './lib/service.js';

const resolver = new Resolver();

const guarded = (fn) => async (req) => {
  try {
    return { ok: true, data: await fn(req) };
  } catch (error) {
    console.error('Baton error:', error && error.message ? error.message : error);
    return { ok: false, error: (error && error.message) || 'Something went wrong.' };
  }
};

resolver.define('bootstrap', guarded(() => service.bootstrap()));

resolver.define('buildBrief', guarded((req) => service.buildBriefFor(req.payload || {})));

resolver.define('saveConfig', guarded((req) => service.saveConfigFor(req.payload || {})));

resolver.define('addNote', guarded(async (req) => {
  const payload = req.payload || {};
  const author = (req.context && req.context.accountId) || 'Handover';
  return service.addNoteFor({ ...payload, author });
}));

resolver.define('issueContext', guarded((req) => {
  const payload = req.payload || {};
  const issueKey = payload.issueKey || (req.context && req.context.extension && req.context.extension.issue && req.context.extension.issue.key);
  return service.issueContextFor({ issueKey });
}));

export const handler = resolver.getDefinitions();
