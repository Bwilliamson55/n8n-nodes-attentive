import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class AttentiveApi implements ICredentialType {
	name = 'attentiveApi';
	displayName = 'Attentive API';
	documentationUrl = 'https://docs.attentivemobile.com/openapi/reference/overview/';
	properties: INodeProperties[] = [
		{
			displayName: 'Default API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description: 'Your Attentive Bearer token. You can find this in the Attentive platform under your custom app settings.',
		},
		{
			displayName: 'Account Map (JSON)',
			name: 'accountMap',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			description:
				'For multi-account setups: a JSON object mapping account names to API keys, e.g. {"us":"key1","borne":"key2"}. Leave empty if you only have one Attentive account.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://api.attentivemobile.com',
			url: '/v2/me',
			method: 'GET',
		},
	};
}
