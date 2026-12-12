export function archivoAFoto(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const max = 800;
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      if (!w || !h) {
        URL.revokeObjectURL(url);
        rej(new Error('No se pudo leer la imagen'));
        return;
      }
      const k = Math.min(1, max / Math.max(w, h));
      const c = document.createElement('canvas');
      c.width = Math.round(w * k);
      c.height = Math.round(h * k);
      const ctx = c.getContext('2d');
      ctx?.drawImage(img, 0, 0, c.width, c.height);
      let out = c.toDataURL('image/webp', 0.8);
      if (out.indexOf('data:image/webp') !== 0) {
        out = c.toDataURL('image/jpeg', 0.82);
      }
      URL.revokeObjectURL(url);
      res(out);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      rej(new Error('No se pudo leer la imagen'));
    };
    img.src = url;
  });
}

export function archivoACrop(file: File, width: number, height: number): Promise<string> {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const ratio = width / height;
      let sw = img.naturalWidth;
      let sh = img.naturalHeight;
      if (!sw || !sh) {
        URL.revokeObjectURL(url);
        rej(new Error('No se pudo leer la imagen'));
        return;
      }
      let sx = 0;
      let sy = 0;
      if (sw / sh > ratio) {
        const nw = sh * ratio;
        sx = (sw - nw) / 2;
        sw = nw;
      } else {
        const nh = sw / ratio;
        sy = (sh - nh) / 2;
        sh = nh;
      }
      const c = document.createElement('canvas');
      c.width = width;
      c.height = height;
      const ctx = c.getContext('2d');
      ctx?.drawImage(img, sx, sy, sw, sh, 0, 0, width, height);
      let out = c.toDataURL('image/webp', 0.82);
      if (out.indexOf('data:image/webp') !== 0) {
        out = c.toDataURL('image/jpeg', 0.85);
      }
      URL.revokeObjectURL(url);
      res(out);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      rej(new Error('No se pudo leer la imagen'));
    };
    img.src = url;
  });
}

export function archivoAPortada(file: File): Promise<string> {
  return archivoACrop(file, 400, 600);
}

export function shrinkPhoto(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onload = () => {
        const k = Math.min(1, 700 / Math.max(im.width, im.height));
        const c = document.createElement('canvas');
        c.width = Math.round(im.width * k);
        c.height = Math.round(im.height * k);
        const ctx = c.getContext('2d');
        ctx?.drawImage(im, 0, 0, c.width, c.height);
        res(c.toDataURL('image/jpeg', 0.72));
      };
      im.onerror = () => rej(new Error('No se pudo leer la imagen'));
      im.src = String(r.result);
    };
    r.onerror = () => rej(new Error('No se pudo leer el archivo'));
    r.readAsDataURL(file);
  });
}

export async function saveJsonFile(name: string, text: string): Promise<'ok' | 'declined' | 'error'> {
  try {
    const a = document.createElement('a');
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return 'ok';
  } catch {
    return 'error';
  }
}
