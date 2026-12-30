import { Button, Card, FileInput, Icon, Stack, StackItem, Text } from "@astryxdesign/core";
import { useState } from "react";


export function Home() {
  const API_URL = "https://api.example.com/"
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  function copyUrl() {
    if (!url) return;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }
  async function upload() {
    if (!file) return;
    setUrl(null);
    setError(null);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch(`${API_URL}/api/upload`, {method: "POST", body: fd})
    const data = await res.json();
    if (!data.ok) {
      setError(data.error ?? "Upload failed");
      return;
    }
    setUrl(data.url);
    
  }

  return(
    <Stack direction="vertical" hAlign="center" gap={3}>
      <Card width="90%" elevation="med">
        <Stack direction="vertical" gap={3}>
          <FileInput
            label="Upload"
            value={file}
            onChange={(files) => {
              setFile(Array.isArray(files) ? files[0] ?? null : files);
              setUrl(null);
              setError(null);
              setCopied(false);
            }}
            description="Upload Files Here"
            mode="dropzone"
          />
          <Button
            label="Upload!"
            variant="primary"
            clickAction={upload}
            isDisabled={!file}
          />
          {error && <Text type="supporting" color="primary" display="block">{error}</Text>}
          {url && (
            <button type="button" onClick={copyUrl} style={{all: "unset", cursor: "pointer"}}>
              <Stack direction="horizontal" gap={1} vAlign="center">
                <Icon icon={copied ? "checkDouble" : "copy"} size="sm" color="secondary" />
                <StackItem size="fill">
                  <Text type="supporting" color="primary" wordBreak="break-all">
                    {copied ? "Copied!" : url}
                  </Text>
                </StackItem>
              </Stack>
            </button>
          )}
        </Stack>
      </Card>
    </Stack>
  );
}