import { useEffect, useRef } from "react";
import { later } from "@/utils/timeout";

function useInterval(
  callBack: () => void,
  interval: number,
  shouldRun: boolean,
) {
  const callBackRef = useRef(callBack);

  useEffect(() => {
    callBackRef.current = callBack;
  }, [callBack]);

  useEffect(() => {
    if (!shouldRun) {
      return;
    }
    let cancel: () => void;
    const wait = () => {
      cancel = later(() => {
        wait();
        callBackRef.current();
      }, interval);
    };
    wait();

    return () => cancel();
  }, [interval, shouldRun]);
}

export default useInterval;
