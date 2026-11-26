(() => {
  if (process.platform !== 'win32') return;

  const fs = require('fs');

  function patchReadlinkError(err) {
    if (err && typeof err === 'object' && err.code === 'EISDIR') {
      err.code = 'EINVAL';
    }
  }

  const origReadlink = fs.readlink;
  fs.readlink = function (...args) {
    const cb = args[args.length - 1];
    if (typeof cb === 'function') {
      args[args.length - 1] = function (err, ...rest) {
        patchReadlinkError(err);
        return cb.call(this, err, ...rest);
      };
    }
    return origReadlink.apply(this, args);
  };

  const origReadlinkSync = fs.readlinkSync;
  fs.readlinkSync = function (...args) {
    try {
      return origReadlinkSync.apply(this, args);
    } catch (err) {
      patchReadlinkError(err);
      throw err;
    }
  };

  if (fs.promises && fs.promises.readlink) {
    const origPromisesReadlink = fs.promises.readlink;
    fs.promises.readlink = async function (...args) {
      try {
        return await origPromisesReadlink.apply(this, args);
      } catch (err) {
        patchReadlinkError(err);
        throw err;
      }
    };
  }
})();
