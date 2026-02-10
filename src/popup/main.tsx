import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import Popup from "./Popup";

// biome-ignore lint/style/noNonNullAssertion: root element is guaranteed in popup.html
createRoot(document.getElementById("root")!).render(
	<StrictMode>
		<Popup />
	</StrictMode>,
);
