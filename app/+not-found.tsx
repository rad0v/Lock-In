import React from "react";
import { router } from "expo-router";
import { Button, Header, Label, Screen, Title } from "../src/components/ui";
import { useSession } from "../src/state/session";
export default function NotFound() {
  const { identity } = useSession();
  return (
    <Screen
      header={<Header back />}
      contentStyle={{ gap: 24, justifyContent: "center" }}
    >
      <Title>This page isn’t here</Title>
      <Label>You can return to LockIn and pick up where you left off.</Label>
      <Button
        title={identity ? "BACK TO FOCUS" : "BACK TO SIGN IN"}
        onPress={() => router.replace(identity ? "/" : "/sign-in")}
      />
    </Screen>
  );
}
