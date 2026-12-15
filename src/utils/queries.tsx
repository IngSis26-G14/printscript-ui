import {useMutation, UseMutationResult, useQuery} from 'react-query';
import { CreationReceipt, CreateSnippet, PaginatedSnippets, Snippet, UpdateSnippet, SnippetFilters } from './snippet.ts';

import {PaginatedUsers} from "./users.ts";
import {TestCase} from "../types/TestCase.ts";
import {FileType} from "../types/FileType.ts";
import {Rule} from "../types/Rule.ts";
import {useAuth0} from "@auth0/auth0-react";
import {useMemo} from "react";
import {SnippetServiceOperations} from "./snippetServiceOperations.ts";


export const useSnippetsOperations = () => {
  const {getAccessTokenSilently} = useAuth0()

  return useMemo<SnippetServiceOperations>(
      () => new SnippetServiceOperations(() => getAccessTokenSilently()),
      [getAccessTokenSilently],
  )
}

export const useGetSnippets = (page: number = 0, pageSize: number = 10, filters: SnippetFilters = {}) => {
  const snippetOperations = useSnippetsOperations()

  return useQuery<PaginatedSnippets, Error>(['listSnippets', page, pageSize, filters], () => snippetOperations.listSnippetDescriptors(page, pageSize, filters));
};

export const useGetFormattedSnippet = () => {
  const snippetOperations = useSnippetsOperations()

  return useMutation<string, Error, string>((snippetId) => snippetOperations.getFormattedSnippet(snippetId));
};

export const useSavedLint = (id: string, enabled: boolean) => {
  const operations = useSnippetsOperations()
  return useQuery(['savedLint', id], () => operations.getLintStatus(id), {
    enabled,
    retry: false,
    refetchInterval: result => result?.status === 'pending' ? 5000 : false,
  })
}

export const useGetSnippetById = (id: string) => {
  const snippetOperations = useSnippetsOperations()

  return useQuery<Snippet | undefined, Error>(['snippet', id], () => snippetOperations.getSnippetById(id), {
    enabled: !!id, // This query will not execute until the id is provided
  });
};

export const useCreateSnippet = ({onSuccess}: {onSuccess: () => void}): UseMutationResult<CreationReceipt, Error, CreateSnippet> => {
  const snippetOperations = useSnippetsOperations()

  return useMutation<CreationReceipt, Error, CreateSnippet>(createSnippet => snippetOperations.createSnippet(createSnippet), {onSuccess});
};

export const useUpdateSnippetById = ({onSuccess}: {onSuccess: () => void}): UseMutationResult<Snippet, Error, {
  id: string;
  updateSnippet: UpdateSnippet
}> => {
  const snippetOperations = useSnippetsOperations()

  return useMutation<Snippet, Error, { id: string; updateSnippet: UpdateSnippet }>(
      ({id, updateSnippet}) => snippetOperations.updateSnippetById(id, updateSnippet),{
        onSuccess,
    }
  );
};

export const useGetUsers = (name: string = "", page: number = 0, pageSize: number = 10) => {
  const snippetOperations = useSnippetsOperations()

  return useQuery<PaginatedUsers, Error>(['users',name,page,pageSize], () => snippetOperations.getUserFriends(name,page, pageSize));
};

export const useShareSnippet = () => {
  const snippetOperations = useSnippetsOperations()

  return useMutation<Snippet, Error, { snippetId: string; userId: string }>(
      ({snippetId, userId}) => snippetOperations.shareSnippet(snippetId, userId)
  );
};


export const useGetTestCases = (snippetId: string) => {
  const snippetOperations = useSnippetsOperations()

  return useQuery<TestCase[] | undefined, Error>(['testCases', snippetId], () => snippetOperations.getTestCases(snippetId), {});
};


export const usePostTestCase = (snippetId: string, {onSuccess}: {onSuccess?: () => void} = {}) => {
  const snippetOperations = useSnippetsOperations()

  return useMutation<TestCase, Error, Partial<TestCase>>(
      (tc) => snippetOperations.postTestCase(snippetId, tc),
      {onSuccess}
  );
};


export const useRemoveTestCase = (snippetId: string, {onSuccess}: {onSuccess: () => void}) => {
  const snippetOperations = useSnippetsOperations()

  return useMutation<string, Error, string>(
      ['removeTestCase', snippetId],
      (id) => snippetOperations.removeTestCase(snippetId, id),
      {
        onSuccess,
      }
  );
};

export type TestCaseResult = "success" | "fail"

export const useTestSnippet = (snippetId: string, {onSuccess}: {onSuccess?: () => void} = {}) => {
  const snippetOperations = useSnippetsOperations()

  return useMutation<TestCaseResult, Error, string>(
      (testId) => snippetOperations.testSnippet(snippetId, testId),
      {onSuccess}
  )
}



export const useGetFormatRules = () => {
  const snippetOperations = useSnippetsOperations()

  return useQuery<Rule[], Error>('formatRules', () => snippetOperations.getFormatRules());
}

export const useModifyFormatRules = ({onSuccess}: {onSuccess: () => void}) => {
  const snippetOperations = useSnippetsOperations()

  return useMutation<Rule[], Error, Rule[]>(
      rule => snippetOperations.modifyFormatRule(rule),
      {onSuccess}
  );
}


export const useGetLintingRules = () => {
  const snippetOperations = useSnippetsOperations()

  return useQuery<Rule[], Error>('lintingRules', () => snippetOperations.getLintingRules());
}


export const useModifyLintingRules = ({onSuccess}: {onSuccess: () => void}) => {
  const snippetOperations = useSnippetsOperations()

  return useMutation<Rule[], Error, Rule[]>(
      rule => snippetOperations.modifyLintingRule(rule),
      {onSuccess}
  );
}

export const useFormatSnippet = () => {
  const snippetOperations = useSnippetsOperations()

  return useMutation<string, Error, {content: string, version?: string}>(
      ({content, version}) => snippetOperations.formatSnippet(content, version)
  );
}

export const useDeleteSnippet = ({onSuccess}: {onSuccess: () => void}) => {
  const snippetOperations = useSnippetsOperations()

  return useMutation<string, Error, string>(
      id => snippetOperations.deleteSnippet(id),
      {
        onSuccess,
      }
  );
}


export const useGetFileTypes = () => {
  const snippetOperations = useSnippetsOperations()

  return useQuery<FileType[], Error>('fileTypes', () => snippetOperations.getFileTypes());
}
