/* Publish panel: writes data/items.json + cover images straight to GitHub
   through the Contents API, using a fine-grained token the owner pastes once. */
(function () {
  var TOKEN_KEY = 'hazza-gh-token';
  var OWNER = 'hazzaalblushi95';
  var REPO = 'hazzaalblushi95.github.io';
  var BRANCH = 'main';
  var API = 'https://api.github.com/repos/' + OWNER + '/' + REPO + '/contents/';
  var ITEMS = 'data/items.json';

  function tok() { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; } }
  function setTok(v) { try { v ? localStorage.setItem(TOKEN_KEY, v) : localStorage.removeItem(TOKEN_KEY); } catch (e) {} }

  function b64(str) {
    var bytes = new TextEncoder().encode(str), bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function b64buf(buf) {
    var bytes = new Uint8Array(buf), bin = '', chunk = 0x8000;
    for (var i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }
  function unb64(b) {
    var bin = atob(b.replace(/\s/g, '')), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function gh(path, opts) {
    opts = opts || {};
    opts.headers = Object.assign({
      'Authorization': 'Bearer ' + tok(),
      'Accept': 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    }, opts.headers || {});
    return fetch(API + path, opts).then(function (r) {
      if (r.status === 404) return null;
      if (!r.ok) return r.text().then(function (t) { throw new Error(r.status + ' ' + t.slice(0, 160)); });
      return r.json();
    });
  }

  function putFile(path, contentB64, message, sha) {
    var body = { message: message, content: contentB64, branch: BRANCH };
    if (sha) body.sha = sha;
    return gh(path, { method: 'PUT', body: JSON.stringify(body) });
  }

  var GIT = 'https://api.github.com/repos/' + OWNER + '/' + REPO + '/git/';
  var MAX_UPLOAD = 95 * 1024 * 1024; /* GitHub hard limit is 100MB per file */

  function ghGit(path, opts) {
    opts = opts || {};
    opts.headers = Object.assign({
      'Authorization': 'Bearer ' + tok(),
      'Accept': 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    }, opts.headers || {});
    return fetch(GIT + path, opts).then(function (r) {
      if (!r.ok) return r.text().then(function (t) { throw new Error(r.status + ' ' + t.slice(0, 180)); });
      return r.json();
    });
  }

  /* Upload one file through the Git Data API (blob -> tree -> commit -> ref).
     Works for any file size GitHub accepts, unlike the Contents API. */
  function uploadBlob(path, file, message) {
    return file.arrayBuffer().then(function (buf) {
      return ghGit('blobs', {
        method: 'POST',
        body: JSON.stringify({ content: b64buf(buf), encoding: 'base64' })
      });
    }).then(function (blob) {
      return ghGit('ref/heads/' + BRANCH).then(function (ref) {
        return ghGit('commits/' + ref.object.sha).then(function (commit) {
          return ghGit('trees', {
            method: 'POST',
            body: JSON.stringify({
              base_tree: commit.tree.sha,
              tree: [{ path: path, mode: '100644', type: 'blob', sha: blob.sha }]
            })
          });
        }).then(function (tree) {
          return ghGit('commits', {
            method: 'POST',
            body: JSON.stringify({ message: message, tree: tree.sha, parents: [ref.object.sha] })
          });
        }).then(function (newCommit) {
          return ghGit('refs/heads/' + BRANCH, {
            method: 'PATCH',
            body: JSON.stringify({ sha: newCommit.sha, force: false })
          });
        });
      });
    });
  }

  function human(bytes) {
    if (bytes >= 1048576) return (bytes / 1048576).toFixed(1) + ' MB';
    if (bytes >= 1024) return Math.round(bytes / 1024) + ' KB';
    return bytes + ' B';
  }

  function readItems() {
    return gh(ITEMS + '?ref=' + BRANCH).then(function (f) {
      if (!f) return { items: [], sha: null };
      var parsed = [];
      try { parsed = JSON.parse(unb64(f.content)); } catch (e) { parsed = []; }
      return { items: Array.isArray(parsed) ? parsed : (parsed.items || []), sha: f.sha };
    });
  }

  function slug(s) {
    return (s || 'cover').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'cover';
  }

  /* direct file link — for files too big for GitHub (100 MB limit) */
  var EXT_AUDIO = ['mp3', 'm4a', 'aac', 'ogg', 'oga', 'opus', 'wav', 'flac', 'weba'];
  var EXT_VIDEO = ['mp4', 'm4v', 'webm', 'ogv', 'mov'];
  function parseDirect(raw) {
    var v = (raw || '').trim();
    if (!v) return { url: '', type: '' };
    var u;
    try { u = new URL(v); } catch (e) { return { error: 'اللينك مش صحيح — لازم يبدأ بـ https://' }; }
    if (u.protocol !== 'https:') return { error: 'اللينك لازم يبدأ بـ https://' };
    if (/(^|\.)(drive|docs)\.google\.com$/i.test(u.hostname)) {
      return { error: 'لينك جوجل درايف مش هيعزف على الموقع. نزّل الملف وارفعه من الجهاز، أو استخدم لينك مباشر (ملف .mp3 أو .mp4) من استضافة ملفات.' };
    }
    var m = u.pathname.toLowerCase().match(/\.([a-z0-9]+)$/);
    var ext = m ? m[1] : '';
    if (EXT_AUDIO.indexOf(ext) > -1) return { url: u.href, type: ext === 'mp3' ? 'audio/mpeg' : 'audio/' + ext };
    if (EXT_VIDEO.indexOf(ext) > -1) return { url: u.href, type: ext === 'mp4' ? 'video/mp4' : 'video/' + ext };
    return { error: 'اللينك لازم ينتهي بامتداد ملف صوت أو فيديو: mp3، m4a، wav، ogg، mp4، webm، mov. أي لينك بيفتح صفحة (يوتيوب أو درايف) مش هيعزف.' };
  }

  function publish(form, status) {
    if (!tok()) { status('لازم تحط التوكن الأول من الإعدادات.', true); return Promise.reject(new Error('no token')); }
    var fd = new FormData(form);
    var item = {
      title_ar: (fd.get('title_ar') || '').trim(),
      title_en: (fd.get('title_en') || '').trim(),
      desc: (fd.get('desc') || '').trim(),
      section: fd.get('section') || 'visual',
      surah: fd.get('surah') ? Number(fd.get('surah')) : null,
      hijri: (fd.get('hijri') || '').trim(),
      video_url: (fd.get('video_url') || '').trim(),
      direct_url: (fd.get('direct_url') || '').trim(),
      media_url: '',
      media_path: '',
      media_type: '',
      cover_path: '',
      created_at: new Date().toISOString()
    };
    if (!item.title_ar) { status('العنوان العربي مطلوب.', true); return Promise.reject(new Error('title')); }

    var base = slug(item.title_en || item.title_ar);
    var coverInput = form.querySelector('#cover-input');
    var coverFile = coverInput && coverInput.files && coverInput.files[0];
    var mediaInput = form.querySelector('#media-input');
    var mediaFile = mediaInput && mediaInput.files && mediaInput.files[0];

    /* routing: video link wins, then uploaded file, then nothing */
    var isYT = /youtu\.?be/.test(item.video_url);

    var direct = parseDirect(item.direct_url);
    if (item.direct_url) {
      if (direct.error) { status(direct.error, true); return Promise.reject(new Error('direct')); }
      if (isYT) { status('عندك لينك يوتيوب فوق. شيله لو عايز تنشر من اللينك المباشر.', true); return Promise.reject(new Error('yt')); }
      if (mediaFile) { status('اختار حاجة واحدة: ملف من الجهاز، أو لينك مباشر — مش الاتنين.', true); return Promise.reject(new Error('both')); }
      item.media_url = direct.url;
      item.media_type = direct.type;
    }

    if (mediaFile && !isYT && !item.media_url) {
      if (mediaFile.size > MAX_UPLOAD) {
        status('الملف ' + human(mediaFile.size) + ' أكبر من 100 ميجا، مش هينفع يترفع على GitHub. حط لينك مباشر للملف في خانة اللينك المباشر.', true);
        return Promise.reject(new Error('too big'));
      }
      var mExt = (mediaFile.name.split('.').pop() || '').toLowerCase();
      item.media_path = 'assets/uploads/' + base + '.' + mExt;
      item.media_type = mediaFile.type || (mExt === 'mp3' ? 'audio/mpeg' : 'video/mp4');
    }

    var steps = [];

    if (coverFile) {
      var ext = (coverFile.name.split('.').pop() || 'jpg').toLowerCase();
      var cpath = 'assets/uploads/' + base + '-cover.' + ext;
      item.cover_path = cpath;
      steps.push(function () {
        status('بنرفع الغلاف…');
        return uploadBlob(cpath, coverFile, 'cover: ' + (item.title_en || item.title_ar));
      });
    }

    if (item.media_path) {
      steps.push(function () {
        status('بنرفع ' + mediaFile.name + ' (' + human(mediaFile.size) + ')…');
        return uploadBlob(item.media_path, mediaFile, 'media: ' + (item.title_en || item.title_ar));
      });
    }

    return steps.reduce(function (p, fn) { return p.then(fn); }, Promise.resolve())
      .then(function () {
        status('بنحدّث data/items.json…');
        return readItems();
      })
      .then(function (cur) {
        var list = cur.items.concat([item]);
        var payload = JSON.stringify(list, null, 2);
        return putFile(ITEMS, b64(payload), 'publish: ' + (item.title_en || item.title_ar), cur.sha);
      })
      .then(function () {
        status('تم النشر ✓ ' + (item.media_path || item.cover_path || '') + ' — الصفحة هتتحدث خلال دقيقة.');
        form.reset();
        var prev = document.getElementById('cover-preview');
        var drop = document.getElementById('cover-drop');
        if (prev) { prev.hidden = true; prev.removeAttribute('src'); }
        if (drop) drop.classList.remove('has-img');
        return item;
      })
      .catch(function (e) {
        if (e && e.message === 'too big') throw e;
        status('فشل النشر: ' + e.message, true);
        throw e;
      });
  }

  window.HazzaPublish = { publish: publish, token: tok, setToken: setTok, human: human, MAX_UPLOAD: MAX_UPLOAD };
})();

