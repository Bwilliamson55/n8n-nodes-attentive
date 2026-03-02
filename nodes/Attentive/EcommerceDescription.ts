import type { INodeProperties } from 'n8n-workflow';
import { accountField, apiKeyOverrideField, emailField, phoneField } from './helpers';

export const ecommerceOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['ecommerceEvent'] } },
		options: [
			{
				name: 'Product View',
				value: 'productView',
				description: 'Track a product view event',
				action: 'Track product view',
			},
			{
				name: 'Add to Cart',
				value: 'addToCart',
				description: 'Track an add-to-cart event',
				action: 'Track add to cart',
			},
			{
				name: 'Purchase',
				value: 'purchase',
				description: 'Track a purchase/order event',
				action: 'Track purchase',
			},
		],
		default: 'purchase',
	},
];

export const ecommerceFields: INodeProperties[] = [
	{
		...accountField,
		displayOptions: { show: { resource: ['ecommerceEvent'] } },
	} as INodeProperties,
	{
		...apiKeyOverrideField,
		displayOptions: { show: { resource: ['ecommerceEvent'] } },
	} as INodeProperties,
	{
		...emailField,
		displayOptions: { show: { resource: ['ecommerceEvent'] } },
		description: 'User email. At least one of email or phone is required.',
	} as INodeProperties,
	{
		...phoneField,
		displayOptions: { show: { resource: ['ecommerceEvent'] } },
	} as INodeProperties,

	// Items JSON — used by all ecommerce operations
	{
		displayName: 'Items (JSON)',
		name: 'items',
		type: 'json',
		required: true,
		displayOptions: { show: { resource: ['ecommerceEvent'] } },
		default: '[]',
		placeholder: '[{"productId": "SKU-123", "productVariantId": "VAR-1", "name": "Widget", "productImage": "https://...", "priceMicros": 2999000000, "currency": "USD", "quantity": 1}]',
		description: 'Array of line items. Each one needs at least a productId and productVariantId.',
	},

	// Purchase-specific fields
	{
		displayName: 'Order ID',
		name: 'orderId',
		type: 'string',
		displayOptions: { show: { resource: ['ecommerceEvent'], operation: ['purchase'] } },
		default: '',
		description: 'External order ID for deduplication',
	},

	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show: { resource: ['ecommerceEvent'] } },
		options: [
			{
				displayName: 'External Event ID',
				name: 'externalEventId',
				type: 'string',
				default: '',
				description: 'Unique ID (UUID) for deduplication',
			},
			{
				displayName: 'Occurred At',
				name: 'occurredAt',
				type: 'string',
				default: '',
				description: 'ISO 8601 timestamp. Events older than 12h won\'t trigger Journeys.',
			},
		],
	},
];
