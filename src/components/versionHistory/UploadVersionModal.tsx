import {
    Modal, ModalOverlay, ModalContent, ModalHeader,
    ModalBody, ModalFooter, ModalCloseButton,
    Button, Text, VStack, Icon, useColorModeValue, Box, Spinner, Alert, AlertIcon, AlertDescription,
} from "@chakra-ui/react";
import { useRef, useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { FiUploadCloud, FiFile, FiX } from "react-icons/fi";

interface UploadVersionModalProps {
    isOpen: boolean;
    onClose: () => void;
    onUpload: (file: File) => Promise<void>;
}

export default function UploadVersionModal({
    isOpen, onClose, onUpload,
}: UploadVersionModalProps) {
    const { t } = useTranslation();
    const [dragging, setDragging] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const borderColor = useColorModeValue("gray.200", "gray.600");
    const activeBorder = useColorModeValue("blue.400", "blue.300");
    const bgZone = useColorModeValue("gray.50", "gray.700");
    const bgActive = useColorModeValue("blue.50", "blue.900");
    const mutedColor = useColorModeValue("gray.500", "gray.400");

    const accept = (dropped: File) => {
        setError(null);
        setFile(dropped);
    };

    const onDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setDragging(false);
        const f = e.dataTransfer.files[0];
        if (f) accept(f);
    }, []);

    const handleSubmit = async () => {
        if (!file) return;
        setUploading(true);
        setError(null);
        try {
            await onUpload(file);
            setFile(null);
            onClose();
        } catch (err: any) {
            // Parse the error message from the backend
            const detail =
                err?.response?.data?.detail ||
                err?.message ||
                t("versions.uploadError", "Upload failed. Please try again.");

            // 409 = identical content, 400 = wrong file / unreadable
            if (err?.response?.status === 409) {
                setError(t("versionHistory.identicalContent", "This version has identical content..."));
            } else if (typeof detail === "string" && detail.toLowerCase().includes("different document")) {
                setError(t("versionHistory.wrongDocument", "The uploaded file appears to be a different document..."));
            } else {
                setError(typeof detail === "string" ? detail : t("versionHistory.uploadError", "Upload failed. Please try again."));
            }
        } finally {
            setUploading(false);
        }
    };

    const handleClose = () => {
        if (uploading) return;
        setFile(null);
        setError(null);
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={handleClose} isCentered size={{ base: "xs", md: "xl" }}>
            <ModalOverlay />
            <ModalContent mx={4}>
                <ModalHeader fontSize={{ base: "sm", md: "md" }} fontWeight="semibold">
                    {t("versionHistory.uploadNew", "Upload New Version")}
                </ModalHeader>
                <ModalCloseButton isDisabled={uploading} />

                <ModalBody pb={2}>
                    <input
                        ref={inputRef}
                        type="file"
                        style={{ display: "none" }}
                        onChange={(e) => { const f = e.target.files?.[0]; if (f) accept(f); }}
                    />

                    {error && (
                        <Alert status="error" borderRadius="md" mb={3} fontSize="xs">
                            <AlertIcon />
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}

                    {!file ? (
                        <Box
                            border="2px dashed"
                            borderColor={dragging ? activeBorder : error ? "red.300" : borderColor}
                            borderRadius="lg"
                            bg={dragging ? bgActive : bgZone}
                            p={{ base: 6, md: 10 }}
                            textAlign="center"
                            cursor="pointer"
                            transition="all 0.15s"
                            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                            onDragLeave={() => setDragging(false)}
                            onDrop={onDrop}
                            onClick={() => inputRef.current?.click()}
                        >
                            <VStack spacing={2}>
                                <Icon as={FiUploadCloud} boxSize={{ base: 6, md: 8 }} color={dragging ? "blue.400" : "gray.400"} />
                                <Text fontWeight="medium" fontSize={{ base: "xs", md: "sm" }}>
                                    {error
                                        ? t("versionHistory.tryAnotherFile", "Try a different file, or")
                                        : t("versionHistory.dropHere", "Drop your file here, or")}
                                    <Text as="span" color="blue.500" textDecoration="underline">
                                        {t("versionHistory.browse", "browse")}
                                    </Text>
                                </Text>
                                <Text fontSize="xs" color={mutedColor}>
                                    {t("versionHistory.anyFileType", "Any file type supported")}
                                </Text>
                            </VStack>
                        </Box>
                    ) : (
                        <Box
                            border="1px solid"
                            borderColor={error ? "red.300" : borderColor}
                            borderRadius="lg"
                            p={3}
                            bg={bgZone}
                        >
                            <VStack spacing={1} align="start">
                                <Text fontSize="xs" fontWeight="semibold" color={mutedColor} textTransform="uppercase" letterSpacing="wide">
                                    {t("versionHistory.selectedFile", "Selected file")}
                                </Text>
                                <Box
                                    display="flex"
                                    alignItems="center"
                                    justifyContent="space-between"
                                    w="full"
                                    bg="white"
                                    _dark={{ bg: "gray.600" }}
                                    borderRadius="md"
                                    px={2}
                                    py={2}
                                    border="1px solid"
                                    borderColor={error ? "red.300" : borderColor}
                                >
                                    <Box display="flex" alignItems="center" gap={2} minW={0}>
                                        <Icon as={FiFile} color={error ? "red.400" : "blue.500"} flexShrink={0} />
                                        <Text fontSize="xs" fontWeight="medium" isTruncated>
                                            {file.name}
                                        </Text>
                                        <Text fontSize="xs" color={mutedColor} flexShrink={0}>
                                            ({(file.size / 1024).toFixed(1)} KB)
                                        </Text>
                                    </Box>
                                    <Icon
                                        as={FiX}
                                        boxSize={4}
                                        color={mutedColor}
                                        cursor="pointer"
                                        flexShrink={0}
                                        ml={2}
                                        onClick={() => { setFile(null); setError(null); }}
                                        _hover={{ color: "red.400" }}
                                    />
                                </Box>
                            </VStack>
                        </Box>
                    )}
                </ModalBody>

                <ModalFooter gap={2}>
                    <Button variant="ghost" size="sm" onClick={handleClose} isDisabled={uploading}>
                        {t("common.cancel", "Cancel")}
                    </Button>
                    <Button
                        colorScheme={error ? "gray" : "blue"}
                        size="sm"
                        onClick={error ? () => { setFile(null); setError(null); inputRef.current?.click(); } : handleSubmit}
                        isDisabled={(!file && !error) || uploading}
                        leftIcon={uploading ? <Spinner size="xs" /> : undefined}
                    >
                        {uploading
                            ? t("versionHistory.saving", "Saving…")
                            : error
                                ? t("versionHistory.chooseDifferentFile", "Choose Different File")
                                : t("versionHistory.saveAsCurrentVersion", "Save as Current Version")}
                    </Button>
                </ModalFooter>
            </ModalContent>
        </Modal>
    );
}