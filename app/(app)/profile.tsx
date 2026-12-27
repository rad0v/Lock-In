import React, { useEffect, useState } from "react";
import { View } from "react-native";
import {
  Button,
  Card,
  Divider,
  ErrorNote,
  Field,
  Header,
  Icon,
  Label,
  Screen,
  SectionLabel,
  Title,
} from "../../src/components/ui";
import { MotionView, StateMotion } from "../../src/components/motion";
import { useSession } from "../../src/state/session";
import { color } from "../../src/theme";
import { feedback } from "../../src/lib/feedback";
import { zone } from "../../src/domain/commitments";

export default function Profile() {
  const { identity, updateName } = useSession();
  const [name, setName] = useState(identity?.name || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    setName(identity?.name || "");
  }, [identity?.name]);
  const save = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      await updateName(name);
      feedback("success");
      setSaved(true);
    } catch {
      setError("Your name was not saved. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Screen
      header={<Header back label="Your profile" />}
      contentStyle={{ gap: 24, paddingTop: 16 }}
    >
      <MotionView style={{ alignItems: "center", gap: 12 }}>
        <StateMotion
          value={identity?.name || ""}
          settle
          style={{
            width: 88,
            height: 88,
            borderRadius: 44,
            backgroundColor: color.surface.card,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {identity?.name ? (
            <Label size={30} bold>
              {identity.name
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part[0])
                .join("")
                .toUpperCase()}
            </Label>
          ) : (
            <Icon name="user" size={34} />
          )}
        </StateMotion>
        <Title>{identity?.name || "Make yourself at home"}</Title>
        <Label muted size={13}>
          {identity?.mode === "cloud"
            ? "Your LockIn account"
            : "Your space on this device"}
        </Label>
      </MotionView>
      <MotionView>
        <Card style={{ gap: 16 }}>
          <SectionLabel>Basic information</SectionLabel>
          <Field
            label="Your name"
            value={name}
            onChangeText={(value) => {
              setName(value);
              setSaved(false);
            }}
            maxLength={80}
            autoComplete="name"
            textContentType="name"
            placeholder="What should we call you?"
            editable={!busy}
          />
          {!!error && <ErrorNote message={error} />}
          <Button
            title="SAVE PROFILE"
            onPress={() => void save()}
            loading={busy}
            disabled={
              !name.trim() || (name.trim() === identity?.name && !saved)
            }
          />
          {saved && (
            <Label
              accessibilityLiveRegion="polite"
              size={13}
              style={{ color: color.success.foreground }}
            >
              Your profile is saved.
            </Label>
          )}
          <Divider />
          <Label size={12} muted>
            Email address
          </Label>
          <Label>{identity?.email || "No email — using this device"}</Label>
          <Label size={12} muted>
            Time zone
          </Label>
          <Label>{zone().replaceAll("_", " ")}</Label>
          {identity?.joinedAt && (
            <>
              <Label size={12} muted>
                Member since
              </Label>
              <Label>
                {new Date(identity.joinedAt).toLocaleDateString(undefined, {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </Label>
            </>
          )}
        </Card>
      </MotionView>
      <Label muted size={12}>
        {identity?.mode === "cloud"
          ? "Your email is managed by your sign-in account. Your commitments and reflections stay private."
          : "Your name and commitments stay on this device. They are separate from a signed-in account."}
      </Label>
    </Screen>
  );
}
