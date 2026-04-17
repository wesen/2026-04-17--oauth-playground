import { configureStore } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";

import { labApi } from "@/api/labApi";
import { flowSlice } from "@/app/flowSlice";

export const store = configureStore({
  reducer: {
    [labApi.reducerPath]: labApi.reducer,
    flow: flowSlice.reducer,
  },
  middleware: (getDefault) => getDefault().concat(labApi.middleware),
});

setupListeners(store.dispatch);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
