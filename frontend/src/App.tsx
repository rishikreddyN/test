import "./index.css";
import "./store/themeStore"; // applies saved theme to <html> before first render
import { AppRouter } from "./routes";

export default function App() {
  return <AppRouter />;
}
