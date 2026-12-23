(async () => {
  const audio = document.getElementById("bgAudio");
  const partCount = 39;
  const parts = await Promise.all(
    Array.from({ length: partCount }, (_, index) =>
      fetch(`./audio-data/part-${String(index).padStart(2, "0")}.txt`)
        .then((response) => {
          if (!response.ok) throw new Error(`Audio segment ${index} could not be loaded`);
          return response.text();
        })
    )
  );

  const base64 = parts.join("").replace(/\\s/g, "");
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

  audio.src = URL.createObjectURL(new Blob([bytes], { type: "audio/mpeg" }));
  audio.load();
})().catch((error) => console.error("Audio loading failed:", error));
