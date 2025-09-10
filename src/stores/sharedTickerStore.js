// sharedTickerStore.js
const tickers = new Map();

export const tickerStore = {
  // регистрируем тикер
  register(id, getX, setX) {
    tickers.set(id, { getX, setX });
  },

  // снимаем регистрацию
  unregister(id) {
    tickers.delete(id);
  },

  // вызывается при drag одного тикера
  broadcastDrag(sourceId, sourceX) {
    for (const [id, ticker] of tickers.entries()) {
      if (id === sourceId) continue; // не трогаем источник
      const x = ticker.getX();
      // инвертируем движение относительно источника
      const dx = sourceX - x;
      ticker.setX(x - dx); // "инверсия" движения
    }
  }
};
