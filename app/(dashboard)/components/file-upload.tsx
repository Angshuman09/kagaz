"use client";

import { Button } from "@/components/ui/button";
import { useState } from "react";
import { v4 as uuidv4 } from "uuid";
import axios from "axios";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/convex/_generated/api";
import { useAction, useMutation } from "convex/react";
import { Loader2 } from "lucide-react";
import { useUser } from "@clerk/clerk-react";
import { toast } from "sonner";

export function FileUpload({ children }: { children: React.ReactNode }) {
  const { user } = useUser();
  const generateUploadUrl = useMutation(api.fileStorage.generateUploadUrl);
  const InsertFileEntry = useMutation(api.fileStorage.AddFileEntryToDB);
  const embedDocuments = useAction(api.myAction.ingest);
  const getFileUrl = useMutation(api.fileStorage.getFileUrl);
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const onFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setFile(e.target.files?.[0] ?? null);
  };

  const onUpload = async () => {
    if (!file) {
      toast.error("Please select a PDF file first");
      return;
    }
    setLoading(true);
    try {
      const postUrl = await generateUploadUrl();
      const result = await fetch(postUrl, {
        method: "POST",
        headers: { "Content-Type": file.type },
        body: file,
      });
      const { storageId } = await result.json();
      const fileId = uuidv4();
      const fileUrl = await getFileUrl({ storageId });
      await InsertFileEntry({
        fileId,
        storageId,
        fileName: name || file.name || "Untitled document",
        createdBy: user?.primaryEmailAddress?.emailAddress as string,
        fileUrl: fileUrl as string,
      });

      const apiResponse = await axios.get(
        "/api/pdf-loader?pdfUrl=" + encodeURIComponent(fileUrl as string),
      );
      await embedDocuments({
        splitText: apiResponse.data.result,
        fileId,
      });
      setOpen(false);
      setFile(null);
      setName(null);
      toast.success(`"${name || file.name || "Untitled document"}" uploaded`);
    } catch (error) {
      console.error("Upload failed:", error);
      toast.error(`Upload failed: ${(error as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Upload PDF</DialogTitle>
          <DialogDescription>
            Choose a PDF from your device and give it a clear name.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label htmlFor="file-1" className="text-[var(--ink)]">
              PDF file
            </Label>
            <Input
              onChange={onFileSelect}
              id="file-1"
              name="file"
              type="file"
              accept=".pdf"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="name-1" className="text-[var(--ink)]">
              Document name
            </Label>
            <Input
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Lecture notes, chapter 4"
              id="name-1"
              name="name"
            />
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" type="button" disabled={loading}>
              Cancel
            </Button>
          </DialogClose>
          <Button disabled={loading} onClick={onUpload} type="button">
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
                Uploading…
              </>
            ) : (
              "Save"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
