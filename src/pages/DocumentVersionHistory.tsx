import { useEffect, useState } from "react";
import {
  Box, Flex, Text, Spinner,
  useColorModeValue, useDisclosure,useToast
} from "@chakra-ui/react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";

import VersionToolbar        from "../components/versionHistory/VersionToolbar";
import VersionSidebar        from "../components/versionHistory/VersionSidebar";
import DocumentDiffPreview   from "../components/versionHistory/DocumentDiffPreview";
import UploadVersionModal from "../components/versionHistory/UploadVersionModal";
import { useVersionHistory } from "../hooks/useVersionHistory";
import { documentsService }  from "../services/documents.services";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage } from "../services/api.services";

export default function DocumentVersionHistoryPage() {
  const { id }   = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t }    = useTranslation();
  const location = useLocation();
  const toast = useToast();

  const { isOpen: isSidebarOpen, onOpen: openSidebar, onClose: closeSidebar } = useDisclosure();
  const { isOpen: isUploadOpen, onOpen: openUpload, onClose: closeUpload } = useDisclosure();

  const pageBg     = useColorModeValue("gray.50",  "gray.900");
  const mutedColor = useColorModeValue("gray.500", "gray.400");

  const [docName, setDocName] = useState("document");

  useEffect(() => {
    if (!id) return;
    documentsService
      .get(id)
      .then((doc) => setDocName(doc.docName ?? "document"))
      .catch(() => {});
  }, [id]);

  useEffect(() => {
    const file = (location.state as { autoUploadFile?: File } | null)
      ?.autoUploadFile;
    if (!file || !id) return;
  
    // Clear the state so a refresh doesn't re-trigger the upload
    window.history.replaceState({}, "");
  
    const autoUpload = async () => {
      try {
        const result = await documentsService.simpleVersionUpload(
          id,
          file,
          userId ?? undefined,
        );
        await refresh();
        toast({
          status: "success",
          title: t("documents.versionCreated", "New version created"),
          description: `v${result.versionNumber} saved`,
          duration: 4000,
          isClosable: true,
        });
      } catch (err) {
        toast({
          status: "error",
          title: extractErrorMessage(err, t("errors.serverError")),
          duration: 5000,
          isClosable: true,
        });
      }
    };
  
    void autoUpload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const {
    filteredGroups,
    selectedVersion,
    selectedId,
    loading,
    detailLoading,
    contentLoading,
    versionContent,
    showDiff,
    restoredId,
    activeFilter,
    setFilter,
    selectVersion,
    toggleDiff,
    restoreVersion,
    deleteVersion,
    renameVersion,
    refresh,
  } = useVersionHistory(id ?? "");
  const { userId } = useAuth();

  const handleSelect = (vid: string) => {
    selectVersion(vid);
    closeSidebar();
  };

  const handleUploadNewVersion = async (file: File) => {
    await documentsService.simpleVersionUpload(id ?? "", file, userId ?? undefined);
    await refresh();
  };

  if (loading) {
    return (
      <Flex h="100%" align="center" justify="center" gap={3} bg={pageBg}>
        <Spinner size="md" color="blue.500" aria-label={t("common.loading", "Loading...")} />
        <Text fontSize="sm" color={mutedColor}>
          {t("common.loading", "Loading...")}
        </Text>
      </Flex>
    );
  }

  return (
    <Flex
      direction="column"
      h="100%"
      overflow="hidden"
      bg={pageBg}
      pl={{ base: 0, md: 8, lg: 10 }}
      pt={{ base: 0, md: 6 }}
    >

      <VersionToolbar
        docName={docName}
        selectedVersion={selectedVersion}
        onBack={() => navigate(`/documents/${id}`)}
        onRestore={restoreVersion}
        onOpenSidebar={openSidebar}
        isSidebarOpen={isSidebarOpen}
        onUploadNewVersion={openUpload} 
      />

      <Flex flex={1} overflow="hidden" minH={0}>
        <Box
          flex={1}
          overflowY="auto"
          bg={pageBg}
          position="relative"
          minW={0}
        >
          {detailLoading && (
            <Flex
              position="absolute"
              inset={0}
              align="center"
              justify="center"
              bg="blackAlpha.100"
              zIndex={1}
            >
              <Spinner
                size="md"
                color="blue.500"
                aria-label={t("common.loadingDetail", "Loading version...")}
              />
            </Flex>
          )}

          <DocumentDiffPreview
            version={selectedVersion}
            showDiff={showDiff}
            plainContent={versionContent}
            contentLoading={contentLoading}
          />
        </Box>

        <VersionSidebar
          groups={filteredGroups}
          selectedId={selectedId}
          showDiff={showDiff}
          restoredId={restoredId}
          activeFilter={activeFilter}
          onFilterChange={setFilter}
          isOpen={isSidebarOpen}
          onClose={closeSidebar}
          onSelect={handleSelect}
          onRestore={restoreVersion}
          onDelete={deleteVersion}
          onRename={renameVersion}
          onToggleDiff={toggleDiff}
        />
        <UploadVersionModal
          isOpen={isUploadOpen}
          onClose={closeUpload}
          onUpload={handleUploadNewVersion}
        />
      </Flex>
    </Flex>
  );
}