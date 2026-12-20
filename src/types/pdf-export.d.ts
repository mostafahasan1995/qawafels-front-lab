declare module "html2canvas" {
  interface Html2CanvasOptions {
    scale?: number;
    backgroundColor?: string;
    useCORS?: boolean;
  }
  function html2canvas(
    element: HTMLElement,
    options?: Html2CanvasOptions
  ): Promise<HTMLCanvasElement>;
  export default html2canvas;
}

declare module "jspdf" {
  export class jsPDF {
    constructor(options?: {
      orientation?: "p" | "l";
      unit?: string;
      format?: string;
    });
    internal: { pageSize: { getWidth(): number; getHeight(): number } };
    addPage(): void;
    addImage(
      imgData: string,
      format: string,
      x: number,
      y: number,
      width: number,
      height: number
    ): void;
    save(filename: string): void;
  }
}
