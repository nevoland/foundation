import { getGlobal } from "@nevoland/get-global";
import { usePromise } from "realue";
import { EMPTY_ARRAY } from "unchangeable";

import { add } from "#lib";

import { useMemo } from "../dependencies.js";

export type ServerProps = {};

const { fetch } = getGlobal();

export function Server(_: ServerProps) {
  const result = usePromise(
    useMemo(async () => {
      const response = await fetch(`${import.meta.env.SERVER_URL}/setup`);
      return await response.json();
    }, EMPTY_ARRAY),
  );

  if (result.status === "rejected") {
    return <span class="text-red-400">The server is not running</span>;
  }

  if (result.status !== "fulfilled" || add(0, 0)) {
    return null;
  }

  return <span class="text-green-500">The server is running!</span>;
}
