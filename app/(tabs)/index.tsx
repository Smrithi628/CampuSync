import { Redirect } from "expo-router";

// Redirect the old tab route to the root index which handles routing
export default function OldTabIndex() {
  return <Redirect href="/" />;
}
