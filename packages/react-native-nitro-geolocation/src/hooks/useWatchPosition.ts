import * as watches from "../api";
import type { UseWatchPositionOptions, UseWatchPositionResult } from "./types";
import { usePositionSubscription } from "./usePositionSubscription";

/**
 * Hook for continuous location tracking.
 * Automatically subscribes/unsubscribes based on component lifecycle.
 *
 * The subscription token is completely hidden from the user.
 * Cleanup is automatic via useEffect.
 *
 * @param options - Location request options
 * @returns Object containing current position, error, and watching status
 *
 * @example
 * ```tsx
 * function LiveTracking() {
 *   const { position, error, isWatching } = useWatchPosition({
 *     enabled: true,
 *     accuracy: { android: "high", ios: "best" },
 *     distanceFilter: 10  // Update every 10 meters
 *   });
 *
 *   if (!isWatching) return <Text>Not watching</Text>;
 *   if (error) return <Text>Error: {error.message}</Text>;
 *   if (!position) return <Text>Waiting for location...</Text>;
 *
 *   return (
 *     <Text>
 *       Current: {position.coords.latitude}, {position.coords.longitude}
 *       Accuracy: {position.coords.accuracy}m
 *     </Text>
 *   );
 * }
 * ```
 */
export function useWatchPosition(
  options?: UseWatchPositionOptions
): UseWatchPositionResult {
  return usePositionSubscription(watches, options);
}
