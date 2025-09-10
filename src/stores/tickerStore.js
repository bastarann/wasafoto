import { defineStore } from "pinia";
import { reactive } from "vue";

export const useTickerStore = defineStore("ticker", () => {
  // В хранилище лежат все зарегистрированные тикеры
  // { [id]: { onPointerDownFromStore, onPointerMoveFromStore, onPointerUpFromStore } }
  const tickers = reactive({});

  function register(id, handlers) {
    // handlers = { onPointerDownFromStore, onPointerMoveFromStore, onPointerUpFromStore }
    tickers[id] = handlers;
  }

  function unregister(id) {
    delete tickers[id];
  }

  // Рассылаем событие "pointerdown" всем, кроме источника
  function broadcastDown(fromId, e) {
    for (const id in tickers) {
      if (id !== fromId) {
        tickers[id].onPointerDownFromStore(e);
      }
    }
  }

  // Рассылаем событие "pointermove"
  function broadcastMove(fromId, e) {
    for (const id in tickers) {
      if (id !== fromId) {
        tickers[id].onPointerMoveFromStore(e);
      }
    }
  }

  // Рассылаем событие "pointerup"
  function broadcastUp(fromId, e) {
    for (const id in tickers) {
      if (id !== fromId) {
        tickers[id].onPointerUpFromStore(e);
      }
    }
  }

  return {
    tickers,
    register,
    unregister,
    broadcastDown,
    broadcastMove,
    broadcastUp,
  };
});
