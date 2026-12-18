import { scan } from './symbols';
self.onmessage = ({ data }) => {
  const { gray, W, H, g, scale } = data;
  self.postMessage(scan(gray, W, H, g, scale));
};
