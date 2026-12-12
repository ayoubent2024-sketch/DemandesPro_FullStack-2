from rest_framework.pagination import PageNumberPagination


class PaginationOptionnelle(PageNumberPagination):
    """
    Pagination à la demande : active seulement si la requête contient ?page=.

    Sans ?page, l'API renvoie toujours un tableau simple : la recherche et le tableau de bord
    du frontend, qui attendent un tableau, continuent de fonctionner. On ne casse pas ses clients.
    """

    page_size = 5
    page_size_query_param = "page_size"
    max_page_size = 50

    def paginate_queryset(self, queryset, request, view=None):
        if self.page_query_param not in request.query_params:
            return None
        return super().paginate_queryset(queryset, request, view)
