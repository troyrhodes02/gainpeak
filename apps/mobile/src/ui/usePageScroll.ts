import { useEffect, useRef, type ComponentRef } from "react";
import type { LayoutChangeEvent, ScrollView } from "react-native";
import { useReduceMotion } from "./useReduceMotion";

/**
 * After a page change (GainPeak 2.0 E5b; design.md §10.1, RD-E-76): once the
 * new page is shown, bring the paged list's top into view in the screen's
 * ScrollView (instantly with Reduce Motion). Nothing happens on first show.
 * Spread `onListLayout` on the view that holds the list (a direct child of
 * the ScrollView's content) and give the ScrollView `scrollRef`. `key` names
 * what is shown (the page, or every list's page on a screen with several);
 * `ready` is whether that page's rows are on screen.
 */
export function usePageScroll(key: string, ready: boolean) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const listY = useRef(0);
  const shown = useRef(key);
  const reduceMotion = useReduceMotion();
  useEffect(() => {
    if (!ready || shown.current === key) return;
    shown.current = key;
    scrollRef.current?.scrollTo?.({
      y: Math.max(0, listY.current - 8),
      animated: !reduceMotion,
    });
  }, [key, ready, reduceMotion]);
  return {
    scrollRef,
    onListLayout: (e: LayoutChangeEvent) => {
      listY.current = e.nativeEvent.layout.y;
    },
  };
}
