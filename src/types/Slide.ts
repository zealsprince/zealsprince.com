/** One picture in the shared slideshow */
export interface Slide {
  src: string
  srcset?: string
  alt: string
  title?: string
  year?: string | number
  note?: string
  /** Where "Full size" goes, when there is a bigger original elsewhere */
  href?: string
  /** Natural size, so the frame holds its shape before the image arrives */
  width: number
  height: number
}
