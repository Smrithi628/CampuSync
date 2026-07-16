import { Redirect } from "expo-router";

// Legacy tabs route — redirect everything to root
export default function OldTabLayout() {
  return <Redirect href="/" />;
}
