import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalCloseButton,
  ModalBody,
  Box,
  Text,
  Spinner,
  Flex,
} from "@chakra-ui/react";
import { useState, useEffect } from "react";
import { documentsService } from "../services/documents.services";

interface Props {
  isOpen:     boolean;
  onClose:    () => void;
  documentId: string;
  docName:    string;
  format:     string;
}

export function DocumentViewerModal({
  isOpen,
  onClose,
  documentId,
  docName,
}: Props) {
  const [iframeUrl, setIframeUrl] = useState<string>("");
  const [loading,   setLoading]   = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setIframeUrl("");
      return;
    }
    setLoading(true);
    setIframeUrl("");
    // small delay so the spinner shows before the heavy iframe loads
    const t = setTimeout(() => {
      setIframeUrl(documentsService.getPreviewUrl(documentId));
      setLoading(false);
    }, 100);
    return () => clearTimeout(t);
  }, [isOpen, documentId]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="5xl"
      scrollBehavior="inside"
    >
      <ModalOverlay backdropFilter="blur(4px)" />
      <ModalContent maxH="90vh" overflow="hidden">
        <ModalHeader fontSize="md" fontWeight="600" noOfLines={1}>
          {docName}
        </ModalHeader>
        <ModalCloseButton />

        <ModalBody p={0} overflow="hidden">
          {loading && (
            <Flex align="center" justify="center" h="400px" gap={3}>
              <Spinner color="blue.400" />
              <Text fontSize="sm" color="gray.500">Loading document…</Text>
            </Flex>
          )}

          {!loading && iframeUrl && (
            <Box
              as="iframe"
              src={iframeUrl}
              w="100%"
              h="80vh"
              border="none"
              display="block"
              bg="#EBF4FF"
              title={docName}
            />
          )}
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}