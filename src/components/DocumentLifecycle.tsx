import { useEffect, useState } from "react";
import {
  Box, Button, Flex, Text, useColorModeValue, useDisclosure, Icon,
} from "@chakra-ui/react";
import { FiSettings } from "react-icons/fi";
import { LifecycleStepper } from "./LifecycleStepper";
import { LifecycleManageModal } from "./LifecycleManageModal";
import type { LifecycleStatus } from "../types/notifications";

interface DocumentLifecycleProps {
  documentId:      string;
  docName:         string;
  currentStatus:   LifecycleStatus;
  currentDeadline: string | null;
  onUpdated?:      () => void;
}

export function DocumentLifecycle({
  documentId,
  docName,
  currentStatus,
  currentDeadline,
  onUpdated,
}: DocumentLifecycleProps) {
  const bg     = useColorModeValue("white",    "gray.800");
  const border = useColorModeValue("gray.200", "gray.700");
  const muted  = useColorModeValue("gray.500", "gray.400");

  // Internal display state, synced from props (so it updates live after save)
  const [displayStatus,   setDisplayStatus]   = useState<LifecycleStatus>(currentStatus);
  const [displayDeadline, setDisplayDeadline] = useState<string | null>(currentDeadline);

  useEffect(() => { setDisplayStatus(currentStatus);     }, [currentStatus]);
  useEffect(() => { setDisplayDeadline(currentDeadline); }, [currentDeadline]);

  const modalDisc = useDisclosure();

  const handleUpdated = () => {
    onUpdated?.();
  };

  return (
    <Box bg={bg} border="1px solid" borderColor={border} borderRadius="xl" shadow="sm" p={{ base: 4, md: 5 }}>
      <Flex justify="space-between" align="center" mb={4}>
        <Text fontWeight="semibold" fontSize="sm">Document Lifecycle</Text>
        <Button
          size="xs" variant="ghost" color={muted}
          leftIcon={<Icon as={FiSettings} />}
          onClick={modalDisc.onOpen}
        >
          Manage
        </Button>
      </Flex>

      <LifecycleStepper status={displayStatus} />

      {displayDeadline && displayStatus !== "expired" && (
        <Text fontSize="xs" color={muted} mt={3}>
          Deadline: {new Date(displayDeadline).toLocaleDateString(undefined, {
            day: "2-digit", month: "long", year: "numeric",
          })}
        </Text>
      )}

      <LifecycleManageModal
        isOpen={modalDisc.isOpen}
        onClose={modalDisc.onClose}
        documentId={documentId}
        docName={docName}
        currentStatus={displayStatus}
        currentDeadline={displayDeadline}
        onUpdated={handleUpdated}
      />
    </Box>
  );
}