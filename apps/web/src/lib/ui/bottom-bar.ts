export function measureBottomBar(bar: 'mini' | 'batch' | 'undo') {
  return (node: HTMLElement) => {
    const root = document.documentElement;
    const property = `--bottom-${bar}`;

    function update() {
      const height = node.offsetHeight;
      root.style.setProperty(property, `${height ? height + 8 : 0}px`);
    }

    update();
    const observer = new ResizeObserver(update);
    observer.observe(node, { box: 'border-box' });
    return () => {
      observer.disconnect();
      root.style.removeProperty(property);
    };
  };
}
