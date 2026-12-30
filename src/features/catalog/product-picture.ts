import { getImageProps } from "next/image";

/**
 * Addresses of smaller copies of a product's picture, for an `<img>`. The
 * original can be close to a megabyte, far more than a phone needs. `sizes`
 * says how wide the picture is on the page.
 */
export function responsivePicture(src: string, sizes: string) {
  const { props } = getImageProps({
    src,
    alt: "",
    width: 1200,
    height: 1600,
    sizes,
  });
  return { src: props.src, srcSet: props.srcSet, sizes: props.sizes };
}

/** One copy about 640 pixels wide, for a scene that draws the picture itself. */
export function smallPicture(src: string): string {
  return getImageProps({ src, alt: "", width: 320, height: 427 }).props.src;
}
