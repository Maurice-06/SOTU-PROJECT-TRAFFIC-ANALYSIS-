"""
Utilitaires de pagination pour l'API
"""
from typing import Generic, TypeVar, List, Optional
from pydantic import BaseModel

T = TypeVar('T')


class PaginatedResponse(BaseModel, Generic[T]):
    """Réponse paginée standard"""
    items: List[T]
    total: int
    page: int
    page_size: int
    total_pages: int
    has_next: bool
    has_previous: bool


def paginate(items: List[T], page: int = 1, page_size: int = 10) -> PaginatedResponse[T]:
    """
    Pagine une liste d'éléments
    
    Args:
        items: Liste d'éléments à paginer
        page: Numéro de page (commence à 1)
        page_size: Nombre d'éléments par page
    
    Returns:
        PaginatedResponse avec les éléments paginés et les métadonnées
    
    Raises:
        ValueError: Si page ou page_size sont invalides
    """
    if page < 1:
        raise ValueError("Le numéro de page doit être >= 1")
    if page_size < 1:
        raise ValueError("La taille de page doit être >= 1")
    if page_size > 500:
        raise ValueError("La taille de page ne peut pas dépasser 500")
    
    total = len(items)
    total_pages = (total + page_size - 1) // page_size  # Arrondi vers le haut
    
    # Calculer les indices
    start_idx = (page - 1) * page_size
    end_idx = start_idx + page_size
    
    # Extraire les éléments de la page
    paginated_items = items[start_idx:end_idx]
    
    return PaginatedResponse(
        items=paginated_items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
        has_next=page < total_pages,
        has_previous=page > 1
    )
