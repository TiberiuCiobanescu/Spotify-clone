import { useEffect, useState } from "react";
import "./SplashScreen.css";
import logo from "./assets/logo.png";

type Props = { onDone: () => void };

export default function SplashScreen({ onDone }: Props) {
  const [hide, setHide] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setHide(true), 1900);
    const t2 = setTimeout(onDone, 2500);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [onDone]);

  return (
    <div className={`splash ${hide ? "splash-hide" : ""}`}>
      <img src={logo} alt="" className="splash-logo-img" />
      <h1 className="splash-title">Music App</h1>
    </div>
  );
}