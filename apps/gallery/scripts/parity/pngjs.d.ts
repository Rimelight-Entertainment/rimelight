// Types for the parts of pngjs (7.x, no bundled declarations) that the parity harness uses.
declare module "pngjs" {
  export interface PNGOptions {
    width?: number;
    height?: number;
  }

  export class PNG {
    width: number;
    height: number;
    data: Buffer;
    constructor(options?: PNGOptions);
    static sync: {
      read(buffer: Buffer, options?: PNGOptions): PNG;
      write(png: PNG, options?: PNGOptions): Buffer;
    };
  }

  const pngjs: { PNG: typeof PNG };
  export default pngjs;
}
