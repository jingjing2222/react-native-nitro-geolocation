import type {
  UseWatchPositionOptions,
  UseWatchPositionResult
} from "../hooks/types";
import { usePositionSubscription } from "../hooks/usePositionSubscription";
import * as watches from "./watch";

export function useWatchPosition(
  options?: UseWatchPositionOptions
): UseWatchPositionResult {
  return usePositionSubscription(watches, options);
}
